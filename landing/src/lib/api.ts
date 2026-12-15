import {
  fixtureFilters,
  fixtureSlugs,
  findFixtureCenter,
  queryFixtureCenters,
} from '@/data/fixtures';
import { buildApiSearch } from './filters';
import { isValidSlug } from './text';
import type {
  ApiError,
  ApiErrorKind,
  ApiResult,
  CenterDetail,
  CenterListResponse,
  CenterQuery,
  FiltersResponse,
  SlugEntry,
} from './types';

export interface PublicApiOptions {
  baseUrl: string;
  /** Serve fixture data instead of calling the API (PUBLIC_FIXTURE_FALLBACK=true). */
  useFixtures?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** Artificial latency of fixtures so skeletons are visible. */
  fixtureDelayMs?: number;
  /** In-memory cache and request de-duplication. Defaults to on. */
  memoryCache?: boolean;
  /** Cloudflare Cache API. Defaults to `caches.default` when the runtime has it. */
  workerCache?: Cache | null;
  /** TTL used when the API response carries no max-age. */
  defaultTtlSeconds?: number;
  now?: () => number;
}

export interface RequestOptions {
  /** Skip the artificial fixture delay (used by head lookups that must not wait). */
  instant?: boolean;
}

export const apiCacheControl = 'public, max-age=60, stale-while-revalidate=300';

export function mapStatus(status: number): ApiErrorKind {
  if (status === 404) return 'not_found';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'bad_request';
  return 'unavailable';
}

export function failure<T>(kind: ApiErrorKind, status: number | null = null): ApiResult<T> {
  return { ok: false, error: { kind, status } };
}

export function parseMaxAge(header: string | null | undefined): number | null {
  const match = /(?:^|[\s,])max-age=(\d+)/i.exec(header ?? '');
  return match ? Number.parseInt(match[1] as string, 10) : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isCenterList(value: unknown): value is CenterListResponse {
  return isObject(value) && Array.isArray(value.items) && typeof value.total === 'number';
}

export function isCenterDetail(value: unknown): value is CenterDetail {
  return (
    isObject(value) &&
    typeof value.slug === 'string' &&
    typeof value.name === 'string' &&
    Array.isArray(value.photos) &&
    Array.isArray(value.courts) &&
    Array.isArray(value.hours) &&
    Array.isArray(value.sports)
  );
}

export function isFilters(value: unknown): value is FiltersResponse {
  return isObject(value) && Array.isArray(value.cities) && Array.isArray(value.sports);
}

export function isSlugList(value: unknown): value is SlugEntry[] {
  return Array.isArray(value);
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Resolves with the value, or null when it takes longer than `ms` (the work keeps running). */
export async function raceBudget<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function detectWorkerCache(): Cache | null {
  const store = (globalThis as { caches?: { default?: Cache } }).caches;
  return store?.default ?? null;
}

interface MemoryEntry {
  expires: number;
  value: unknown;
}

export function createPublicApi(options: PublicApiOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const useFixtures = options.useFixtures ?? false;
  const fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const timeoutMs = options.timeoutMs ?? 5000;
  const fixtureDelayMs = options.fixtureDelayMs ?? 400;
  const memoryCache = options.memoryCache ?? true;
  const defaultTtl = options.defaultTtlSeconds ?? 60;
  const now = options.now ?? Date.now;
  const memory = new Map<string, MemoryEntry>();
  const inflight = new Map<string, Promise<ApiResult<unknown>>>();

  function workerCache(): Cache | null {
    return options.workerCache === undefined ? detectWorkerCache() : options.workerCache;
  }

  async function fromWorkerCache(url: string): Promise<unknown | undefined> {
    const cache = workerCache();
    if (!cache) return undefined;
    try {
      const hit = await cache.match(new Request(url));
      return hit ? ((await hit.json()) as unknown) : undefined;
    } catch {
      return undefined;
    }
  }

  async function toWorkerCache(url: string, body: string, ttl: number): Promise<void> {
    const cache = workerCache();
    if (!cache || ttl <= 0) return;
    try {
      await cache.put(
        new Request(url),
        new Response(body, {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` },
        }),
      );
    } catch {
      // The cache is an optimisation only.
    }
  }

  async function network<T>(path: string, validate: (value: unknown) => value is T): Promise<ApiResult<T>> {
    const url = `${baseUrl}${path}`;
    let response: Response;
    try {
      response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      return failure('unavailable');
    }
    if (!response.ok) {
      return failure(mapStatus(response.status), response.status);
    }
    let text: string;
    let body: unknown;
    try {
      text = await response.text();
      body = JSON.parse(text) as unknown;
    } catch {
      return failure('invalid', response.status);
    }
    if (!validate(body)) {
      return failure('invalid', response.status);
    }
    const ttl = parseMaxAge(response.headers.get('Cache-Control')) ?? defaultTtl;
    if (memoryCache && ttl > 0) {
      memory.set(url, { expires: now() + ttl * 1000, value: body });
      if (memory.size > 300) {
        memory.delete(memory.keys().next().value as string);
      }
    }
    await toWorkerCache(url, text, ttl);
    return { ok: true, data: body };
  }

  async function load<T>(path: string, validate: (value: unknown) => value is T): Promise<ApiResult<T>> {
    const url = `${baseUrl}${path}`;
    if (memoryCache) {
      const hit = memory.get(url);
      if (hit && hit.expires > now()) {
        return { ok: true, data: hit.value as T };
      }
      const pending = inflight.get(url);
      if (pending) {
        return (await pending) as ApiResult<T>;
      }
    }
    const work = (async (): Promise<ApiResult<T>> => {
      const cached = await fromWorkerCache(url);
      if (cached !== undefined && validate(cached)) {
        if (memoryCache) memory.set(url, { expires: now() + defaultTtl * 1000, value: cached });
        return { ok: true, data: cached };
      }
      return network(path, validate);
    })();
    if (!memoryCache) return work;
    inflight.set(url, work);
    try {
      return await work;
    } finally {
      inflight.delete(url);
    }
  }

  async function fixture<T>(value: () => T | null, request?: RequestOptions): Promise<ApiResult<T>> {
    if (!request?.instant && fixtureDelayMs > 0) {
      await delay(fixtureDelayMs);
    }
    const result = value();
    return result === null ? failure('not_found', 404) : { ok: true, data: result };
  }

  return {
    getCenters(query: CenterQuery = {}, request?: RequestOptions): Promise<ApiResult<CenterListResponse>> {
      return useFixtures
        ? fixture(() => queryFixtureCenters(query), request)
        : load(`/api/public/centers?${buildApiSearch(query)}`, isCenterList);
    },

    getCenter(citySlug: string, slug: string, request?: RequestOptions): Promise<ApiResult<CenterDetail>> {
      if (!isValidSlug(citySlug) || !isValidSlug(slug)) {
        return Promise.resolve(failure('not_found', 404));
      }
      return useFixtures
        ? fixture(() => findFixtureCenter(citySlug, slug), request)
        : load(`/api/public/centers/${encodeURIComponent(citySlug)}/${encodeURIComponent(slug)}`, isCenterDetail);
    },

    getFilters(request?: RequestOptions): Promise<ApiResult<FiltersResponse>> {
      return useFixtures ? fixture(() => fixtureFilters(), request) : load('/api/public/filters', isFilters);
    },

    getSlugs(request?: RequestOptions): Promise<ApiResult<SlugEntry[]>> {
      return useFixtures ? fixture(() => fixtureSlugs(), request) : load('/api/public/slugs', isSlugList);
    },
  };
}

export type PublicApi = ReturnType<typeof createPublicApi>;
export type { ApiError };
