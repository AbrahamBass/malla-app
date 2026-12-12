import { directoryCacheControl, sportOptions } from './config';
import { parsePositiveInt, slugify } from './text';
import type { DataSource } from './types';

export interface DirectoryFilters {
  q: string;
  sport: string;
  city: string;
  page: number;
}

export function readDirectoryFilters(params: URLSearchParams): DirectoryFilters {
  const sport = params.get('sport')?.trim() ?? '';
  return {
    q: (params.get('q') ?? '').trim().slice(0, 80),
    sport: (sportOptions as readonly string[]).includes(sport) ? sport : '',
    city: slugify(params.get('city') ?? ''),
    page: Math.min(parsePositiveInt(params.get('page'), 1), 500),
  };
}

export function directoryCacheHeaders(source: DataSource): Record<string, string> {
  if (source === 'api') {
    return { 'Cache-Control': directoryCacheControl };
  }
  if (source === 'fixtures') {
    return { 'Cache-Control': 'public, max-age=0, s-maxage=30' };
  }
  return { 'Cache-Control': 'no-store' };
}

export function applyHeaders(response: { headers: Headers }, headers: Record<string, string>): void {
  for (const [name, value] of Object.entries(headers)) {
    response.headers.set(name, value);
  }
}

export function notFoundResponse(): Response {
  return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
}
