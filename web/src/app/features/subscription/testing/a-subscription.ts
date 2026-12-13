import { Charge } from '../domain/charge';
import { Invoice } from '../domain/invoice';
import { Subscription } from '../domain/subscription';

export function aSubscription(overrides: Partial<Subscription> = {}): Subscription {
  return {
    access: 'trial',
    status: 'active',
    blockReason: null,
    validUntil: '2026-01-16T12:00:00Z',
    blockedAt: '2026-01-21T12:00:00Z',
    daysLeft: 10,
    monthlyPrice: 129900,
    hasPaid: false,
    canPay: true,
    nextPeriodStart: '2026-01-16T12:00:00Z',
    nextPeriodEnd: '2026-02-16T12:00:00Z',
    ...overrides,
  };
}

export function aPaidSubscription(overrides: Partial<Subscription> = {}): Subscription {
  return aSubscription({
    access: 'paid',
    hasPaid: true,
    daysLeft: 20,
    canPay: false,
    validUntil: '2026-02-16T12:00:00Z',
    blockedAt: '2026-02-21T12:00:00Z',
    nextPeriodStart: '2026-02-16T12:00:00Z',
    nextPeriodEnd: '2026-03-16T12:00:00Z',
    ...overrides,
  });
}

export function aBlockedSubscription(overrides: Partial<Subscription> = {}): Subscription {
  return aSubscription({
    access: 'blocked',
    blockReason: 'unpaid',
    daysLeft: 0,
    validUntil: '2026-01-16T12:00:00Z',
    blockedAt: '2026-01-21T12:00:00Z',
    ...overrides,
  });
}

export function aCharge(overrides: Partial<Charge> = {}): Charge {
  return {
    invoiceId: 'inv-1',
    amount: 129900,
    qr: 'data:image/png;base64,QR',
    brebKey: null,
    expiresAt: '2026-01-10T12:45:00Z',
    periodStart: '2026-01-16T12:00:00Z',
    periodEnd: '2026-02-16T12:00:00Z',
    ...overrides,
  };
}

export function anInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-1',
    sequence: 1,
    amount: 129900,
    status: 'paid',
    periodStart: '2026-01-16T12:00:00Z',
    periodEnd: '2026-02-16T12:00:00Z',
    paidAt: '2026-01-15T12:00:00Z',
    method: 'factus',
    createdAt: '2026-01-14T12:00:00Z',
    ...overrides,
  };
}
