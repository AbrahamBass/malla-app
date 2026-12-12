import { describe, expect, it, vi } from 'vitest';
import { createApiClient, filterFixtureCenters } from './api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const failingFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error('network down'));

describe('api client', () => {
  it('returns api data when the request succeeds', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([{ city: 'Bogotá', citySlug: 'bogota', centers: 3 }]));
    const client = createApiClient({ baseUrl: 'http://api.test/', fetchImpl });
    const result = await client.getCities();
    expect(result.source).toBe('api');
    expect(result.data).toHaveLength(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/api/public/cities');
  });

  it('falls back to fixtures when the api is unreachable', async () => {
    const client = createApiClient({ baseUrl: 'http://api.test', fetchImpl: failingFetch });
    const cities = await client.getCities();
    const centers = await client.getCenters({ city: 'cali' });
    expect(cities.source).toBe('fixtures');
    expect(cities.data.length).toBeGreaterThanOrEqual(4);
    expect(centers.source).toBe('fixtures');
    expect(centers.data.items.every((item) => item.citySlug === 'cali')).toBe(true);
  });

  it('falls back to fixtures on server errors and invalid payloads', async () => {
    const serverError = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 503));
    const invalid = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ nope: true }));
    expect((await createApiClient({ baseUrl: 'http://api.test', fetchImpl: serverError }).getCenters()).source).toBe(
      'fixtures',
    );
    expect((await createApiClient({ baseUrl: 'http://api.test', fetchImpl: invalid }).getCenters()).source).toBe(
      'fixtures',
    );
  });

  it('reports unavailable when fixtures are disabled', async () => {
    const client = createApiClient({ baseUrl: 'http://api.test', fetchImpl: failingFetch, useFixtures: false });
    const result = await client.getCenters();
    expect(result.source).toBe('unavailable');
    expect(result.data).toEqual({ items: [], total: 0 });
  });

  it('returns null for a 404 center without using fixtures', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 404 }));
    const result = await createApiClient({ baseUrl: 'http://api.test', fetchImpl }).getCenter('golazo-arena');
    expect(result).toEqual({ data: null, source: 'api' });
  });

  it('serves a fixture center when the api is down', async () => {
    const result = await createApiClient({ baseUrl: 'http://api.test', fetchImpl: failingFetch }).getCenter(
      'golazo-arena',
    );
    expect(result.source).toBe('fixtures');
    expect(result.data?.name).toBe('Golazo Arena');
  });

  it('sends filters and pagination as query params', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ items: [], total: 0 }));
    await createApiClient({ baseUrl: 'http://api.test', fetchImpl }).getCenters({
      city: 'bogota',
      sport: 'Pádel',
      q: 'norte',
      page: 2,
      pageSize: 6,
    });
    const url = new URL(String(fetchImpl.mock.calls[0]?.[0]));
    expect(url.searchParams.get('city')).toBe('bogota');
    expect(url.searchParams.get('sport')).toBe('Pádel');
    expect(url.searchParams.get('q')).toBe('norte');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('pageSize')).toBe('6');
  });
});

describe('fixture filtering', () => {
  it('ignores accents and case in search and sport', () => {
    expect(filterFixtureCenters({ q: 'padel' }).total).toBeGreaterThan(0);
    expect(filterFixtureCenters({ sport: 'padel' }).items.every((item) => item.sports.includes('Pádel'))).toBe(true);
  });

  it('paginates', () => {
    const page = filterFixtureCenters({ page: 2, pageSize: 3 });
    expect(page.items).toHaveLength(3);
    expect(page.total).toBe(8);
  });
});
