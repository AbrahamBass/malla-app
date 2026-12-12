import { fixtureCenterSummaries, fixtureCenters, fixtureCities } from '@/data/fixtures';
import { apiUrl, directoryPageSize, fixtureFallback } from './config';
import { normalizeText } from './text';
import type {
  ApiResult,
  CenterDetail,
  CenterListResponse,
  CenterQuery,
  CenterSummary,
  CitySummary,
} from './types';

export interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  useFixtures?: boolean;
}

export interface CenterLocation {
  slug: string;
  citySlug: string;
}

export function filterFixtureCenters(query: CenterQuery): CenterListResponse {
  const pageSize = query.pageSize ?? directoryPageSize;
  const page = Math.max(1, query.page ?? 1);
  const text = query.q ? normalizeText(query.q) : '';
  const sport = query.sport ? normalizeText(query.sport) : '';
  const matches = fixtureCenterSummaries.filter((center: CenterSummary) => {
    if (query.city && center.citySlug !== query.city) {
      return false;
    }
    if (sport && !center.sports.some((item) => normalizeText(item) === sport)) {
      return false;
    }
    if (text) {
      const haystack = normalizeText(`${center.name} ${center.city} ${center.address} ${center.sports.join(' ')}`);
      return haystack.includes(text);
    }
    return true;
  });
  return { items: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length };
}

function isCityList(value: unknown): value is CitySummary[] {
  return Array.isArray(value);
}

function isCenterList(value: unknown): value is CenterListResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as CenterListResponse).items) &&
    typeof (value as CenterListResponse).total === 'number'
  );
}

export function createApiClient(options: ApiClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 4000;
  const useFixtures = options.useFixtures ?? true;

  async function request(path: string): Promise<unknown | undefined> {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 404) {
      return undefined;
    }
    if (!response.ok) {
      throw new Error(`Public API responded ${response.status}`);
    }
    return (await response.json()) as unknown;
  }

  function offline<T>(fixture: T, empty: T): ApiResult<T> {
    return useFixtures ? { data: fixture, source: 'fixtures' } : { data: empty, source: 'unavailable' };
  }

  async function getCities(): Promise<ApiResult<CitySummary[]>> {
    try {
      const body = await request('/api/public/cities');
      if (!isCityList(body)) {
        throw new Error('Unexpected cities payload');
      }
      return { data: body, source: 'api' };
    } catch {
      return offline(fixtureCities, []);
    }
  }

  async function getCenters(query: CenterQuery = {}): Promise<ApiResult<CenterListResponse>> {
    const params = new URLSearchParams();
    if (query.city) params.set('city', query.city);
    if (query.sport) params.set('sport', query.sport);
    if (query.q) params.set('q', query.q);
    params.set('page', String(query.page ?? 1));
    params.set('pageSize', String(query.pageSize ?? directoryPageSize));
    try {
      const body = await request(`/api/public/centers?${params.toString()}`);
      if (!isCenterList(body)) {
        throw new Error('Unexpected centers payload');
      }
      return { data: body, source: 'api' };
    } catch {
      return offline(filterFixtureCenters(query), { items: [], total: 0 });
    }
  }

  async function getCenter(slug: string): Promise<ApiResult<CenterDetail | null>> {
    try {
      const body = await request(`/api/public/centers/${encodeURIComponent(slug)}`);
      if (body === undefined) {
        return { data: null, source: 'api' };
      }
      if (typeof body !== 'object' || body === null) {
        throw new Error('Unexpected center payload');
      }
      return { data: body as CenterDetail, source: 'api' };
    } catch {
      const fixture = fixtureCenters.find((center) => center.slug === slug) ?? null;
      return offline(fixture, null);
    }
  }

  async function listCenterLocations(): Promise<ApiResult<CenterLocation[]>> {
    const pageSize = 24;
    const locations: CenterLocation[] = [];
    try {
      for (let page = 1; page <= 100; page += 1) {
        const body = await request(`/api/public/centers?page=${page}&pageSize=${pageSize}`);
        if (!isCenterList(body)) {
          throw new Error('Unexpected centers payload');
        }
        locations.push(...body.items.map((item) => ({ slug: item.slug, citySlug: item.citySlug })));
        if (body.items.length < pageSize || locations.length >= body.total) {
          break;
        }
      }
      return { data: locations, source: 'api' };
    } catch {
      return { data: [], source: useFixtures ? 'fixtures' : 'unavailable' };
    }
  }

  return { getCities, getCenters, getCenter, listCenterLocations };
}

export const api = createApiClient({ baseUrl: apiUrl, useFixtures: fixtureFallback });
