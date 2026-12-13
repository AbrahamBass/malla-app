import {
  aBlockedBusiness,
  aBusiness,
  aPaidBusiness,
  aSuspendedBusiness,
} from '../testing/a-business';
import { filterBusinesses, NO_FILTER } from './business-filter';

describe('filterBusinesses', () => {
  const golazo = aBusiness({ id: '1', name: 'Canchas El Golazo', ownerUsername: 'golazo' });
  const padel = aPaidBusiness({ id: '2', name: 'Pádel Norte', ownerUsername: 'ana.norte' });
  const grace = aBusiness({ id: '3', name: 'La Esquina', access: 'grace', ownerUsername: 'esq' });
  const blocked = aBlockedBusiness({ id: '4', name: 'Fútbol Sur', ownerUsername: null });
  const suspended = aSuspendedBusiness({ id: '5', name: 'Tenis Club', ownerUsername: 'tenis' });
  const all = [golazo, padel, grace, blocked, suspended];
  const ids = (businesses: readonly { id: string }[]) => businesses.map((business) => business.id);

  it('keeps everything without filters', () => {
    expect(ids(filterBusinesses(all, NO_FILTER))).toEqual(['1', '2', '3', '4', '5']);
  });

  it('keeps only the businesses in grace', () => {
    expect(ids(filterBusinesses(all, { search: '', quick: 'grace' }))).toEqual(['3']);
  });

  it('keeps the blocked and suspended businesses', () => {
    expect(ids(filterBusinesses(all, { search: '', quick: 'blocked' }))).toEqual(['4', '5']);
  });

  it('searches by business name ignoring case', () => {
    expect(ids(filterBusinesses(all, { search: 'GOLAZO', quick: 'all' }))).toEqual(['1']);
  });

  it('searches by owner username', () => {
    expect(ids(filterBusinesses(all, { search: 'ana.n', quick: 'all' }))).toEqual(['2']);
  });

  it('ignores accents on both sides', () => {
    expect(ids(filterBusinesses(all, { search: 'padel', quick: 'all' }))).toEqual(['2']);
    expect(ids(filterBusinesses(all, { search: 'futbol', quick: 'all' }))).toEqual(['4']);
  });

  it('ignores spaces around the search', () => {
    expect(ids(filterBusinesses(all, { search: '  tenis  ', quick: 'all' }))).toEqual(['5']);
  });

  it('does not fail on a business without owner', () => {
    expect(ids(filterBusinesses(all, { search: 'sur', quick: 'all' }))).toEqual(['4']);
  });

  it('combines the quick filter and the search', () => {
    expect(ids(filterBusinesses(all, { search: 'club', quick: 'blocked' }))).toEqual(['5']);
    expect(ids(filterBusinesses(all, { search: 'club', quick: 'grace' }))).toEqual([]);
  });

  it('returns nothing when no business matches', () => {
    expect(filterBusinesses(all, { search: 'zzz', quick: 'all' })).toEqual([]);
  });
});
