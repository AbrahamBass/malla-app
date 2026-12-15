import { describe, expect, it } from 'vitest';
import {
  buildApiSearch,
  directoryHref,
  filtersToApiQuery,
  filtersToSearch,
  hasActiveFilters,
  parseFilters,
  resultsSummary,
} from './filters';

describe('parseFilters', () => {
  it('reads and sanitises the query', () => {
    expect(parseFilters('?city=Bogota&sport=padel&q=%20hola%20%20mundo%20&page=3')).toEqual({
      city: 'bogota',
      sport: 'padel',
      q: 'hola mundo',
      page: 3,
    });
  });

  it('drops malformed values and clamps the page', () => {
    expect(parseFilters('city=../x&sport=a b&page=-2').page).toBe(1);
    expect(parseFilters('city=../x&sport=a b')).toMatchObject({ city: '', sport: '' });
    expect(parseFilters('page=abc').page).toBe(1);
    expect(parseFilters('page=99999').page).toBe(500);
    expect(parseFilters(`q=${'x'.repeat(200)}`).q).toHaveLength(80);
  });

  it('accepts URLSearchParams and defaults to empty', () => {
    expect(parseFilters(new URLSearchParams())).toEqual({ q: '', city: '', sport: '', page: 1 });
  });
});

describe('filtersToSearch', () => {
  it('serialises in a stable order and omits defaults', () => {
    expect(filtersToSearch({ q: '', city: '', sport: '', page: 1 })).toBe('');
    expect(filtersToSearch({ q: 'sur', city: 'cali', sport: 'padel', page: 2 })).toBe('?city=cali&sport=padel&q=sur&page=2');
    expect(filtersToSearch({ q: 'a b', city: '', sport: '', page: 1 })).toBe('?q=a+b');
  });

  it('round-trips with parseFilters', () => {
    const filters = { q: 'cancha sur', city: 'medellin', sport: 'futbol', page: 4 };
    expect(parseFilters(filtersToSearch(filters))).toEqual(filters);
  });

  it('builds hrefs', () => {
    expect(directoryHref({ q: '', city: 'cali', sport: '', page: 1 })).toBe('/centros?city=cali');
    expect(directoryHref({ q: '', city: '', sport: '', page: 1 }, '/centros/lista')).toBe('/centros/lista');
  });
});

describe('API query', () => {
  it('leaves empty filters out and always sends page and pageSize', () => {
    expect(buildApiSearch(filtersToApiQuery({ q: '', city: '', sport: '', page: 1 }))).toBe('page=1&pageSize=12');
    expect(buildApiSearch(filtersToApiQuery({ q: 'a&b', city: 'cali', sport: 'padel', page: 2 }))).toBe(
      'city=cali&sport=padel&q=a%26b&page=2&pageSize=12',
    );
  });

  it('detects active filters', () => {
    expect(hasActiveFilters({ q: '', city: '', sport: '', page: 5 })).toBe(false);
    expect(hasActiveFilters({ q: '', city: 'cali', sport: '', page: 1 })).toBe(true);
  });
});

describe('resultsSummary', () => {
  const none = { q: '', city: '', sport: '', page: 1 };
  it('pluralises and lists the active filters', () => {
    expect(resultsSummary(1, none, {})).toBe('1 centro');
    expect(resultsSummary(15, none, {})).toBe('15 centros');
    expect(resultsSummary(3, { ...none, q: 'sur' }, { city: 'Cali', sport: 'Pádel' })).toBe(
      '3 centros · Pádel · Cali · “sur”',
    );
  });
});
