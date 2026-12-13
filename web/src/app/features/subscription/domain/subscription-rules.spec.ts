import { aBlockedSubscription, aPaidSubscription, aSubscription } from '../testing/a-subscription';
import {
  canPayNow,
  findNotice,
  hasPaymentLanded,
  isRestricted,
  needsSupport,
  NOTICE_DAYS,
} from './subscription-rules';

describe('isRestricted', () => {
  it.each([['trial'], ['paid'], ['grace']] as const)('does not restrict %s access', (access) => {
    expect(isRestricted(aSubscription({ access }))).toBe(false);
  });

  it('restricts blocked access', () => {
    expect(isRestricted(aBlockedSubscription())).toBe(true);
  });
});

describe('needsSupport', () => {
  it('does not need support while unpaid', () => {
    expect(needsSupport(aBlockedSubscription({ blockReason: 'unpaid' }))).toBe(false);
  });

  it('does not need support while active without a block', () => {
    expect(needsSupport(aSubscription())).toBe(false);
  });

  it('needs support when suspended', () => {
    const subscription = aBlockedSubscription({ status: 'suspended', blockReason: 'suspended' });

    expect(needsSupport(subscription)).toBe(true);
  });

  it('needs support when canceled', () => {
    const subscription = aBlockedSubscription({ status: 'canceled', blockReason: 'canceled' });

    expect(needsSupport(subscription)).toBe(true);
  });

  it('needs support when the status is not active even without a reason', () => {
    expect(needsSupport(aSubscription({ status: 'suspended' }))).toBe(true);
  });
});

describe('canPayNow', () => {
  it('lets an administrator pay when the API allows it', () => {
    expect(canPayNow(aSubscription({ canPay: true }), true)).toBe(true);
  });

  it('lets an administrator pay while blocked for non payment', () => {
    expect(canPayNow(aBlockedSubscription({ canPay: true }), true)).toBe(true);
  });

  it('never lets a receptionist pay', () => {
    expect(canPayNow(aSubscription({ canPay: true }), false)).toBe(false);
  });

  it('does not let anyone pay when the API forbids it', () => {
    expect(canPayNow(aSubscription({ canPay: false }), true)).toBe(false);
  });

  it('does not let anyone pay a suspended subscription', () => {
    const subscription = aBlockedSubscription({
      canPay: true,
      status: 'suspended',
      blockReason: 'suspended',
    });

    expect(canPayNow(subscription, true)).toBe(false);
  });
});

describe('hasPaymentLanded', () => {
  it('detects the first payment of a trial', () => {
    expect(hasPaymentLanded(aSubscription(), aPaidSubscription())).toBe(true);
  });

  it('detects a payment that lifts a block', () => {
    expect(hasPaymentLanded(aBlockedSubscription(), aPaidSubscription())).toBe(true);
  });

  it('detects a payment made during the grace period', () => {
    expect(hasPaymentLanded(aSubscription({ access: 'grace' }), aPaidSubscription())).toBe(true);
  });

  it('detects a renewal that moves the paid month forward', () => {
    const before = aPaidSubscription({ validUntil: '2026-02-16T12:00:00Z' });
    const after = aPaidSubscription({ validUntil: '2026-03-16T12:00:00Z' });

    expect(hasPaymentLanded(before, after)).toBe(true);
  });

  it('does not see a payment when a paid month did not move', () => {
    const before = aPaidSubscription({ validUntil: '2026-02-16T12:00:00Z' });

    expect(hasPaymentLanded(before, before)).toBe(false);
  });

  it('does not see a payment while the access is not paid', () => {
    expect(hasPaymentLanded(aSubscription(), aSubscription({ daysLeft: 9 }))).toBe(false);
  });

  it('sees a payment when there was no previous status', () => {
    expect(hasPaymentLanded(null, aPaidSubscription())).toBe(true);
  });

  it('does not see a renewal when the new month has no date', () => {
    const before = aPaidSubscription();
    const after = aPaidSubscription({ validUntil: null });

    expect(hasPaymentLanded(before, after)).toBe(false);
  });

  it('sees a renewal when the previous month had no date', () => {
    const before = aPaidSubscription({ validUntil: null });

    expect(hasPaymentLanded(before, aPaidSubscription())).toBe(true);
  });
});

describe('findNotice', () => {
  it('warns during the last 5 days of the trial', () => {
    const subscription = aSubscription({ access: 'trial', daysLeft: NOTICE_DAYS });

    expect(findNotice(subscription)).toEqual({
      kind: 'trial_ending',
      daysLeft: 5,
      deadline: subscription.validUntil,
      canPay: true,
    });
  });

  it('stays silent when the trial has 6 days left', () => {
    expect(findNotice(aSubscription({ access: 'trial', daysLeft: NOTICE_DAYS + 1 }))).toBeNull();
  });

  it('warns on the last day of the trial', () => {
    expect(findNotice(aSubscription({ access: 'trial', daysLeft: 0 }))?.kind).toBe('trial_ending');
  });

  it('warns during the grace period with the date access stops', () => {
    const subscription = aSubscription({ access: 'grace', daysLeft: 3, hasPaid: true });

    expect(findNotice(subscription)).toEqual({
      kind: 'grace',
      daysLeft: 3,
      deadline: subscription.blockedAt,
      canPay: true,
    });
  });

  it('warns during the grace period even with many days left', () => {
    expect(findNotice(aSubscription({ access: 'grace', daysLeft: 9 }))?.kind).toBe('grace');
  });

  it('asks to renew a paid month with 5 days left', () => {
    const subscription = aPaidSubscription({ daysLeft: 5, canPay: true });

    expect(findNotice(subscription)).toEqual({
      kind: 'renewal_due',
      daysLeft: 5,
      deadline: subscription.validUntil,
      canPay: true,
    });
  });

  it('stays silent when a paid month has 6 days left', () => {
    expect(findNotice(aPaidSubscription({ daysLeft: 6, canPay: true }))).toBeNull();
  });

  it('stays silent when a paid month cannot be paid yet', () => {
    expect(findNotice(aPaidSubscription({ daysLeft: 2, canPay: false }))).toBeNull();
  });

  it('stays silent when access is blocked', () => {
    expect(findNotice(aBlockedSubscription())).toBeNull();
  });
});
