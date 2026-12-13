import { anEvent } from '../testing/a-business';
import { findReviewEvents, needsReview } from './business-event';

describe('needsReview', () => {
  it.each([['duplicate_payment'], ['short_payment']] as const)('flags a %s', (type) => {
    expect(needsReview(anEvent({ type }))).toBe(true);
  });

  it.each([
    ['trial_started'],
    ['trial_extended'],
    ['suspended'],
    ['reactivated'],
    ['canceled'],
    ['payment_applied'],
    ['manual_payment'],
    ['invoice_created'],
  ] as const)('does not flag a %s', (type) => {
    expect(needsReview(anEvent({ type }))).toBe(false);
  });
});

describe('findReviewEvents', () => {
  it('keeps only the events the owner must review', () => {
    const duplicate = anEvent({ type: 'duplicate_payment' });
    const events = [anEvent(), duplicate, anEvent({ type: 'manual_payment' })];

    expect(findReviewEvents(events)).toEqual([duplicate]);
  });

  it('returns nothing when there is nothing to review', () => {
    expect(findReviewEvents([anEvent()])).toEqual([]);
  });
});
