import { aBookingDetail, aPayment } from '../testing/builders';
import { canPay, hasPendingCharge, maxPayable, minPayable } from './booking-payments';

const NOW = new Date('2026-10-08T15:10:00.000Z');

describe('canPay', () => {
  it.each(['pending', 'confirmed'] as const)(
    'allows paying a %s booking with a balance',
    (status) => {
      expect(canPay(aBookingDetail({ status, pendingAmount: 1 }))).toBe(true);
    },
  );

  it('does not allow paying a booking without a balance', () => {
    expect(canPay(aBookingDetail({ status: 'confirmed', pendingAmount: 0 }))).toBe(false);
  });

  it.each(['completed', 'cancelled', 'no_show'] as const)(
    'does not allow paying a %s booking',
    (status) => {
      expect(canPay(aBookingDetail({ status, pendingAmount: 50000 }))).toBe(false);
    },
  );
});

describe('maxPayable', () => {
  it('is the pending balance when nothing is in flight', () => {
    expect(maxPayable(aBookingDetail({ pendingAmount: 50000 }), NOW)).toBe(50000);
  });

  it('subtracts a transfer charge that is still open', () => {
    const open = aPayment({
      method: 'transfer',
      status: 'pending',
      amount: 20000,
      createdAt: '2026-10-08T15:00:00.000Z',
    });

    expect(maxPayable(aBookingDetail({ pendingAmount: 50000, payments: [open] }), NOW)).toBe(30000);
  });

  it('ignores a transfer charge older than twenty minutes', () => {
    const expired = aPayment({
      method: 'transfer',
      status: 'pending',
      amount: 20000,
      createdAt: '2026-10-08T14:49:59.000Z',
    });

    expect(maxPayable(aBookingDetail({ pendingAmount: 50000, payments: [expired] }), NOW)).toBe(
      50000,
    );
  });

  it('never goes below zero', () => {
    const open = aPayment({
      status: 'pending',
      amount: 60000,
      createdAt: '2026-10-08T15:05:00.000Z',
    });

    expect(maxPayable(aBookingDetail({ pendingAmount: 50000, payments: [open] }), NOW)).toBe(0);
  });
});

describe('minPayable', () => {
  it('requires at least one peso for cash and card', () => {
    expect(minPayable('cash')).toBe(1);
    expect(minPayable('card_terminal')).toBe(1);
  });

  it('requires at least ten thousand pesos for a transfer', () => {
    expect(minPayable('transfer')).toBe(10_000);
  });
});

describe('hasPendingCharge', () => {
  it('is true while a payment waits for the customer', () => {
    expect(hasPendingCharge(aBookingDetail({ payments: [aPayment({ status: 'pending' })] }))).toBe(
      true,
    );
  });

  it('is false when every payment is settled', () => {
    expect(hasPendingCharge(aBookingDetail({ payments: [aPayment({ status: 'paid' })] }))).toBe(
      false,
    );
  });
});
