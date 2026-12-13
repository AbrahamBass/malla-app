import { Business } from './business';

export type QuickFilter = 'all' | 'grace' | 'blocked';

export interface BusinessFilter {
  readonly search: string;
  readonly quick: QuickFilter;
}

export const NO_FILTER: BusinessFilter = { search: '', quick: 'all' };

const ACCENTS = /[̀-ͯ]/g;

function normalize(text: string): string {
  return text.normalize('NFD').replace(ACCENTS, '').toLowerCase().trim();
}

function matchesQuick(business: Business, quick: QuickFilter): boolean {
  switch (quick) {
    case 'all':
      return true;
    case 'grace':
      return business.access === 'grace';
    case 'blocked':
      return business.access === 'blocked';
  }
}

function matchesSearch(business: Business, search: string): boolean {
  const term = normalize(search);
  if (term === '') {
    return true;
  }
  return [business.name, business.ownerUsername ?? ''].some((text) =>
    normalize(text).includes(term),
  );
}

export function filterBusinesses(
  businesses: readonly Business[],
  filter: BusinessFilter,
): readonly Business[] {
  return businesses.filter(
    (business) => matchesQuick(business, filter.quick) && matchesSearch(business, filter.search),
  );
}
