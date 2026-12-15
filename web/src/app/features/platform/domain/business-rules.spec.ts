import { aBusiness, aPaidBusiness, aSuspendedBusiness } from '../testing/a-business';
import {
  canExtendTrial,
  canHideListing,
  canReactivate,
  canRegisterPayment,
  canShowListing,
  canSuspend,
  isValidPaymentAmount,
  isValidTrialDays,
  isValidUsername,
} from './business-rules';

describe('canExtendTrial', () => {
  it('allows extending the trial of a business that never paid', () => {
    expect(canExtendTrial(aBusiness())).toBe(true);
  });

  it('does not allow extending once the business paid', () => {
    expect(canExtendTrial(aPaidBusiness())).toBe(false);
  });

  it('does not allow extending a canceled business', () => {
    expect(canExtendTrial(aBusiness({ status: 'canceled' }))).toBe(false);
  });
});

describe('canSuspend and canReactivate', () => {
  it('suspends only active businesses', () => {
    expect(canSuspend(aBusiness())).toBe(true);
    expect(canSuspend(aSuspendedBusiness())).toBe(false);
    expect(canSuspend(aBusiness({ status: 'canceled' }))).toBe(false);
  });

  it('reactivates only suspended businesses', () => {
    expect(canReactivate(aSuspendedBusiness())).toBe(true);
    expect(canReactivate(aBusiness())).toBe(false);
    expect(canReactivate(aBusiness({ status: 'canceled' }))).toBe(false);
  });
});

describe('canHideListing and canShowListing', () => {
  it('hides only a published listing', () => {
    expect(canHideListing(aBusiness({ listing: 'published' }))).toBe(true);
    expect(canHideListing(aBusiness({ listing: 'hidden' }))).toBe(false);
    expect(canHideListing(aBusiness({ listing: 'not_published' }))).toBe(false);
  });

  it('shows only a hidden listing', () => {
    expect(canShowListing(aBusiness({ listing: 'hidden' }))).toBe(true);
    expect(canShowListing(aBusiness({ listing: 'published' }))).toBe(false);
    expect(canShowListing(aBusiness({ listing: 'not_published' }))).toBe(false);
  });
});

describe('canRegisterPayment', () => {
  it('registers payments for active and suspended businesses', () => {
    expect(canRegisterPayment(aBusiness())).toBe(true);
    expect(canRegisterPayment(aSuspendedBusiness())).toBe(true);
  });

  it('does not register payments for a canceled business', () => {
    expect(canRegisterPayment(aBusiness({ status: 'canceled' }))).toBe(false);
  });
});

describe('isValidTrialDays', () => {
  it.each([[1], [30], [365]])('accepts %i days', (days) => {
    expect(isValidTrialDays(days)).toBe(true);
  });

  it.each([[0], [-5], [366], [1.5], [Number.NaN]])('rejects %s days', (days) => {
    expect(isValidTrialDays(days)).toBe(false);
  });
});

describe('isValidPaymentAmount', () => {
  it.each([[1], [129900], [100_000_000]])('accepts %i', (amount) => {
    expect(isValidPaymentAmount(amount)).toBe(true);
  });

  it.each([[0], [-1], [100_000_001], [10.5]])('rejects %s', (amount) => {
    expect(isValidPaymentAmount(amount)).toBe(false);
  });
});

describe('isValidUsername', () => {
  it.each([['abc'], ['ana.gomez'], ['a_b-c.9'], ['a'.repeat(60)]])('accepts %s', (username) => {
    expect(isValidUsername(username)).toBe(true);
  });

  it.each([['ab'], ['a'.repeat(61)], ['ana gomez'], ['ana@mail'], ['']])(
    'rejects "%s"',
    (username) => {
      expect(isValidUsername(username)).toBe(false);
    },
  );
});
