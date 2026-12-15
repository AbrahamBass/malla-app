import { describe, expect, it, vi } from 'vitest';
import { createPublicApi, mapStatus, parseMaxAge, raceBudget } from './api';

function jsonResponse(body: unknown, init: { status?: number; cacheControl?: string } = {}): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { 'Content-Type': 'application/json', ...(init.cacheControl ? { 'Cache-Control': init.cacheControl } : {}) },
  });
}

const listBody = { items: [], total: 0 };
const detailBody = {
  slug: 's',
  name: 'N',
  city: 'C',
  citySlug: 'c',
  address: 'A',
  description: 'D',
  sports: [],
  whatsapp: '573000000000',
  whatsappUrl: 'https://wa.me/573000000000',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=x',
  photos: [],
  courts: [],
  hours: [],
};

function apiWith(fetchImpl: unknown, extra: Partial<Parameters<typeof createPublicApi>[0]> = {}) {
  return createPublicApi({ baseUrl: 'https://api.test/', fetchImpl: fetchImpl as typeof fetch, workerCache: null, ...extra });
}

describe('fixtures mode', () => {
  const api = createPublicApi({ baseUrl: 'https://unused.test', useFixtures: true, fixtureDelayMs: 0 });

  it('never calls the network', async () => {
    const fetchImpl = vi.fn();
    const offline = apiWith(fetchImpl, { baseUrl: 'https://unused.test', useFixtures: true, fixtureDelayMs: 0 });
    await offline.getCenters({});
    await offline.getFilters();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns about 14 centers across 3 cities and paginates', async () => {
    const all = await api.getCenters({ pageSize: 24 });
    expect(all.ok && all.data.total).toBeGreaterThanOrEqual(14);
    const filters = await api.getFilters();
    expect(filters.ok && filters.data.cities).toHaveLength(3);
    const page2 = await api.getCenters({ page: 2, pageSize: 12 });
    expect(page2.ok && page2.data.items.length).toBe((all.ok ? all.data.total : 0) - 12);
  });

  it('filters by city, sport and accent-insensitive text', async () => {
    const city = await api.getCenters({ city: 'cali' });
    expect(city.ok && city.data.items.every((item) => item.citySlug === 'cali')).toBe(true);
    const sport = await api.getCenters({ sport: 'padel', pageSize: 24 });
    expect(sport.ok && sport.data.items.every((item) => item.sports.some((s) => s.key === 'padel'))).toBe(true);
    const text = await api.getCenters({ q: 'PADEL', pageSize: 24 });
    expect(text.ok && text.data.total).toBeGreaterThan(0);
    const none = await api.getCenters({ q: 'zzzzzz' });
    expect(none.ok && none.data).toEqual({ items: [], total: 0 });
  });

  it('serves details and maps a missing center to not_found', async () => {
    const found = await api.getCenter('bogota', 'padel-club-usaquen');
    expect(found.ok && found.data.courts.length).toBeGreaterThanOrEqual(2);
    expect(found.ok && found.data.photos[0]?.url1600).toContain('https://picsum.photos/seed/');
    const missing = await api.getCenter('bogota', 'no-existe');
    expect(missing).toEqual({ ok: false, error: { kind: 'not_found', status: 404 } });
  });

  it('applies the artificial delay unless instant', async () => {
    const slow = createPublicApi({ baseUrl: 'https://unused.test', useFixtures: true, fixtureDelayMs: 40 });
    const started = Date.now();
    await slow.getFilters();
    expect(Date.now() - started).toBeGreaterThanOrEqual(30);
    const quick = Date.now();
    await slow.getFilters({ instant: true });
    expect(Date.now() - quick).toBeLessThan(30);
  });
});

describe('API mode', () => {
  it('builds the query with defaults and trims the base url', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(listBody));
    await apiWith(fetchImpl).getCenters({ city: 'bogota', sport: 'padel', q: 'sur', page: 2, pageSize: 12 });
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://api.test/api/public/centers?city=bogota&sport=padel&q=sur&page=2&pageSize=12',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    );
    const bare = vi.fn(async () => jsonResponse(listBody));
    await apiWith(bare).getCenters();
    expect((bare.mock.calls[0] as unknown[])[0]).toBe('https://api.test/api/public/centers?page=1&pageSize=12');
  });

  it('clamps pageSize to 1..24', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(listBody));
    await apiWith(fetchImpl, { memoryCache: false }).getCenters({ pageSize: 99, page: 0 });
    expect((fetchImpl.mock.calls[0] as unknown[])[0]).toContain('page=1&pageSize=24');
  });

  it('calls the detail, filters and slugs endpoints', async () => {
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (input: string) => {
      calls.push(String(input));
      return jsonResponse(input.endsWith('/filters') ? { cities: [], sports: [] } : input.endsWith('/slugs') ? [] : detailBody);
    });
    const api = apiWith(fetchImpl);
    expect((await api.getCenter('bogota', 's')).ok).toBe(true);
    expect((await api.getFilters()).ok).toBe(true);
    expect((await api.getSlugs()).ok).toBe(true);
    expect(calls).toEqual([
      'https://api.test/api/public/centers/bogota/s',
      'https://api.test/api/public/filters',
      'https://api.test/api/public/slugs',
    ]);
  });

  it('maps statuses to error kinds', async () => {
    const cases: [number, string][] = [
      [404, 'not_found'],
      [429, 'rate_limited'],
      [400, 'bad_request'],
      [500, 'unavailable'],
      [503, 'unavailable'],
    ];
    for (const [status, kind] of cases) {
      const api = apiWith(
        vi.fn(async () => jsonResponse({ status }, { status })),
        { memoryCache: false },
      );
      expect(await api.getCenters()).toEqual({ ok: false, error: { kind, status } });
      expect(mapStatus(status)).toBe(kind);
    }
  });

  it('maps network failures, bad json and wrong payloads', async () => {
    const down = apiWith(
      vi.fn(async () => Promise.reject(new TypeError('fetch failed'))),
      { memoryCache: false },
    );
    expect(await down.getCenters()).toEqual({ ok: false, error: { kind: 'unavailable', status: null } });
    const html = apiWith(
      vi.fn(async () => new Response('<html>', { status: 200 })),
      { memoryCache: false },
    );
    expect((await html.getCenters()).ok).toBe(false);
    const wrong = apiWith(
      vi.fn(async () => jsonResponse({ nope: true })),
      { memoryCache: false },
    );
    expect(await wrong.getCenters()).toEqual({ ok: false, error: { kind: 'invalid', status: 200 } });
    const wrongDetail = apiWith(
      vi.fn(async () => jsonResponse({ slug: 'x' })),
      { memoryCache: false },
    );
    expect(await wrongDetail.getCenter('a', 'b')).toMatchObject({ ok: false, error: { kind: 'invalid' } });
  });

  it('answers 404 for malformed slugs without calling the API', async () => {
    const fetchImpl = vi.fn();
    const api = apiWith(fetchImpl);
    expect(await api.getCenter('Bogotá', 'x')).toMatchObject({ ok: false, error: { kind: 'not_found' } });
    expect(await api.getCenter('a', '../etc')).toMatchObject({ ok: false, error: { kind: 'not_found' } });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('does not cache failures', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 500 }))
      .mockResolvedValueOnce(jsonResponse(listBody));
    const api = apiWith(fetchImpl);
    expect((await api.getCenters()).ok).toBe(false);
    expect((await api.getCenters()).ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe('caching', () => {
  it('serves repeated calls from memory until the max-age expires', async () => {
    let clock = 1_000;
    const fetchImpl = vi.fn(async () =>
      jsonResponse(listBody, { cacheControl: 'public, max-age=60, stale-while-revalidate=300' }),
    );
    const api = apiWith(fetchImpl, { now: () => clock });
    await api.getCenters();
    await api.getCenters();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    clock += 61_000;
    await api.getCenters();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('shares one request between concurrent callers', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(listBody));
    const api = apiWith(fetchImpl);
    await Promise.all([api.getCenters(), api.getCenters(), api.getCenters()]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('respects max-age=0 and can be switched off', async () => {
    const zero = vi.fn(async () => jsonResponse(listBody, { cacheControl: 'max-age=0' }));
    const api = apiWith(zero);
    await api.getCenters();
    await api.getCenters();
    expect(zero).toHaveBeenCalledTimes(2);
    const off = vi.fn(async () => jsonResponse(listBody));
    const noCache = apiWith(off, { memoryCache: false });
    await noCache.getCenters();
    await noCache.getCenters();
    expect(off).toHaveBeenCalledTimes(2);
  });

  it('reads from and writes to the Worker Cache API', async () => {
    const store = new Map<string, Response>();
    const workerCache = {
      match: vi.fn(async (request: Request) => store.get(request.url)?.clone()),
      put: vi.fn(async (request: Request, response: Response) => {
        store.set(request.url, response);
      }),
    } as unknown as Cache;
    const fetchImpl = vi.fn(async () => jsonResponse(listBody, { cacheControl: 'public, max-age=60' }));
    await apiWith(fetchImpl, { workerCache, memoryCache: false }).getCenters();
    expect(workerCache.put).toHaveBeenCalledTimes(1);
    const stored = [...store.values()][0] as Response;
    expect(stored.headers.get('Cache-Control')).toBe('public, max-age=60');
    // A fresh client (new isolate) finds it in the Worker cache and skips the network.
    await apiWith(fetchImpl, { workerCache, memoryCache: false }).getCenters();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('parses max-age', () => {
    expect(parseMaxAge('public, max-age=60, stale-while-revalidate=300')).toBe(60);
    expect(parseMaxAge('s-maxage=10')).toBeNull();
    expect(parseMaxAge(null)).toBeNull();
  });
});

describe('raceBudget', () => {
  it('returns the value when it is fast and null when it is slow', async () => {
    expect(await raceBudget(Promise.resolve('ok'), 50)).toBe('ok');
    expect(await raceBudget(new Promise((resolve) => setTimeout(() => resolve('late'), 80)), 10)).toBeNull();
  });
});
