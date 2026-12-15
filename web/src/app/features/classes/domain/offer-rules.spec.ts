import { OfferDraft } from './instructor';
import {
  changeOfferKind,
  findOfferIssue,
  findOfferProblem,
  MAX_PRICE,
  newOffer,
} from './offer-rules';

function anOfferDraft(changes: Partial<OfferDraft> = {}): OfferDraft {
  return {
    id: 'offer-1',
    kind: 'individual',
    price: 60000,
    capacity: 1,
    isActive: true,
    ...changes,
  };
}

describe('newOffer', () => {
  it('is an active individual offer without id and without price', () => {
    expect(newOffer()).toEqual({
      id: null,
      kind: 'individual',
      price: 0,
      capacity: 1,
      isActive: true,
    });
  });
});

describe('changeOfferKind', () => {
  it('makes a group offer admit the minimum group capacity', () => {
    expect(changeOfferKind(anOfferDraft(), 'group')).toMatchObject({ kind: 'group', capacity: 2 });
  });

  it('makes an individual offer admit one seat and keeps the rest', () => {
    const group = anOfferDraft({ kind: 'group', capacity: 6, id: null });

    expect(changeOfferKind(group, 'individual')).toEqual({
      id: null,
      kind: 'individual',
      price: 60000,
      capacity: 1,
      isActive: true,
    });
  });
});

describe('findOfferIssue', () => {
  it('accepts an individual offer with one seat', () => {
    expect(findOfferIssue(anOfferDraft())).toBeNull();
  });

  it.each([2, 7, 12])('accepts a group offer with %s seats', (capacity) => {
    expect(findOfferIssue(anOfferDraft({ kind: 'group', capacity }))).toBeNull();
  });

  it.each([0, 1, 13, 2.5])('rejects a group offer with %s seats', (capacity) => {
    expect(findOfferIssue(anOfferDraft({ kind: 'group', capacity }))).toBe('INVALID_CAPACITY');
  });

  it.each([0, 2, 12])('rejects an individual offer with %s seats', (capacity) => {
    expect(findOfferIssue(anOfferDraft({ capacity }))).toBe('INVALID_CAPACITY');
  });

  it('accepts the lowest and the highest price', () => {
    expect(findOfferIssue(anOfferDraft({ price: 1 }))).toBeNull();
    expect(findOfferIssue(anOfferDraft({ price: MAX_PRICE }))).toBeNull();
  });

  it.each([0, -5, MAX_PRICE + 1, 1500.5])('rejects the price %s', (price) => {
    expect(findOfferIssue(anOfferDraft({ price }))).toBe('INVALID_PRICE');
  });

  it('reports the price before the capacity', () => {
    expect(findOfferIssue(anOfferDraft({ price: 0, capacity: 5 }))).toBe('INVALID_PRICE');
  });
});

describe('findOfferProblem', () => {
  it('accepts an empty list', () => {
    expect(findOfferProblem([])).toBeNull();
  });

  it('points to the first invalid offer', () => {
    const offers = [anOfferDraft(), anOfferDraft({ price: 0 }), anOfferDraft({ capacity: 9 })];

    expect(findOfferProblem(offers)).toEqual({ index: 1, issue: 'INVALID_PRICE' });
  });
});
