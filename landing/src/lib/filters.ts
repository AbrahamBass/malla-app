import { parsePositiveInt } from './text';
import type { CenterQuery } from './types';

export const directoryPageSize = 12;
export const maxPage = 500;

export interface DirectoryFilters {
  q: string;
  city: string;
  sport: string;
  page: number;
}

export const emptyFilters: DirectoryFilters = { q: '', city: '', sport: '', page: 1 };

const keyPattern = /^[a-z0-9][a-z0-9_-]{0,59}$/i;

function cleanKey(value: string | null): string {
  const trimmed = (value ?? '').trim();
  return keyPattern.test(trimmed) ? trimmed.toLowerCase() : '';
}

/** Reads and sanitises filters from a URL query. Unknown or malformed values are dropped. */
export function parseFilters(input: URLSearchParams | string): DirectoryFilters {
  const params = typeof input === 'string' ? new URLSearchParams(input) : input;
  return {
    q: (params.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
    city: cleanKey(params.get('city')),
    sport: cleanKey(params.get('sport')),
    page: Math.min(parsePositiveInt(params.get('page'), 1), maxPage),
  };
}

/** Canonical query string ("" when nothing is set): city, sport, q, page, with page 1 omitted. */
export function filtersToSearch(filters: DirectoryFilters): string {
  const params = new URLSearchParams();
  if (filters.city) params.set('city', filters.city);
  if (filters.sport) params.set('sport', filters.sport);
  if (filters.q) params.set('q', filters.q);
  if (filters.page > 1) params.set('page', String(filters.page));
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function directoryHref(filters: DirectoryFilters, path = '/centros'): string {
  return `${path}${filtersToSearch(filters)}`;
}

export function hasActiveFilters(filters: DirectoryFilters): boolean {
  return Boolean(filters.q || filters.city || filters.sport);
}

/** Query sent to the public API: always page and pageSize, empty filters left out. */
export function filtersToApiQuery(filters: DirectoryFilters, pageSize = directoryPageSize): CenterQuery {
  return {
    city: filters.city || undefined,
    sport: filters.sport || undefined,
    q: filters.q || undefined,
    page: filters.page,
    pageSize,
  };
}

export function buildApiSearch(query: CenterQuery): string {
  const params = new URLSearchParams();
  if (query.city) params.set('city', query.city);
  if (query.sport) params.set('sport', query.sport);
  if (query.q) params.set('q', query.q);
  params.set('page', String(Math.max(1, query.page ?? 1)));
  params.set('pageSize', String(Math.min(24, Math.max(1, query.pageSize ?? directoryPageSize))));
  return params.toString();
}

export function resultsSummary(
  total: number,
  filters: DirectoryFilters,
  labels: { city?: string | undefined; sport?: string | undefined },
): string {
  const noun = total === 1 ? 'centro' : 'centros';
  const parts: string[] = [];
  if (labels.sport) parts.push(labels.sport);
  if (labels.city) parts.push(labels.city);
  if (filters.q) parts.push(`“${filters.q}”`);
  return parts.length > 0 ? `${total} ${noun} · ${parts.join(' · ')}` : `${total} ${noun}`;
}
