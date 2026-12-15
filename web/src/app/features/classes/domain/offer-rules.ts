import { OfferDraft, OfferKind } from './instructor';

export const MIN_PRICE = 1;
export const MAX_PRICE = 100_000_000;
export const INDIVIDUAL_CAPACITY = 1;
export const MIN_GROUP_CAPACITY = 2;
export const MAX_GROUP_CAPACITY = 12;

export type OfferIssue = 'INVALID_PRICE' | 'INVALID_CAPACITY';

export interface OfferProblem {
  readonly index: number;
  readonly issue: OfferIssue;
}

export function newOffer(): OfferDraft {
  return { id: null, kind: 'individual', price: 0, capacity: INDIVIDUAL_CAPACITY, isActive: true };
}

export function changeOfferKind(offer: OfferDraft, kind: OfferKind): OfferDraft {
  const capacity = kind === 'individual' ? INDIVIDUAL_CAPACITY : MIN_GROUP_CAPACITY;
  return { ...offer, kind, capacity };
}

function isPriceValid(price: number): boolean {
  return Number.isInteger(price) && price >= MIN_PRICE && price <= MAX_PRICE;
}

function isCapacityValid({ kind, capacity }: OfferDraft): boolean {
  if (kind === 'individual') {
    return capacity === INDIVIDUAL_CAPACITY;
  }
  return (
    Number.isInteger(capacity) && capacity >= MIN_GROUP_CAPACITY && capacity <= MAX_GROUP_CAPACITY
  );
}

export function findOfferIssue(offer: OfferDraft): OfferIssue | null {
  if (!isPriceValid(offer.price)) {
    return 'INVALID_PRICE';
  }
  return isCapacityValid(offer) ? null : 'INVALID_CAPACITY';
}

export function findOfferProblem(offers: readonly OfferDraft[]): OfferProblem | null {
  for (const [index, offer] of offers.entries()) {
    const issue = findOfferIssue(offer);
    if (issue !== null) {
      return { index, issue };
    }
  }
  return null;
}
