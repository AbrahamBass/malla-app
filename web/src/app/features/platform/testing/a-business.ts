import { Business } from '../domain/business';
import { BusinessDetail } from '../domain/business-detail';
import { BusinessEvent } from '../domain/business-event';
import { BusinessInvoice } from '../domain/business-invoice';
import { BusinessCredentials } from '../domain/new-business';

export function aBusiness(overrides: Partial<Business> = {}): Business {
  return {
    id: 'b1',
    name: 'Canchas El Golazo',
    ownerUsername: 'golazo',
    createdAt: '2026-01-02T12:00:00Z',
    status: 'active',
    access: 'trial',
    blockReason: null,
    validUntil: '2026-01-17T12:00:00Z',
    blockedAt: '2026-01-22T12:00:00Z',
    daysLeft: 10,
    monthlyPrice: 129900,
    hasPaid: false,
    listing: 'not_published',
    ...overrides,
  };
}

export function aPaidBusiness(overrides: Partial<Business> = {}): Business {
  return aBusiness({
    access: 'paid',
    hasPaid: true,
    daysLeft: 20,
    validUntil: '2026-02-16T12:00:00Z',
    blockedAt: '2026-02-21T12:00:00Z',
    ...overrides,
  });
}

export function aBlockedBusiness(overrides: Partial<Business> = {}): Business {
  return aBusiness({ access: 'blocked', blockReason: 'unpaid', daysLeft: 0, ...overrides });
}

export function aSuspendedBusiness(overrides: Partial<Business> = {}): Business {
  return aBlockedBusiness({ status: 'suspended', blockReason: 'suspended', ...overrides });
}

export function anEvent(overrides: Partial<BusinessEvent> = {}): BusinessEvent {
  return {
    type: 'trial_started',
    detail: null,
    actor: 'sistema',
    occurredAt: '2026-01-02T12:00:00Z',
    ...overrides,
  };
}

export function anInvoice(overrides: Partial<BusinessInvoice> = {}): BusinessInvoice {
  return {
    id: 'inv-1',
    sequence: 1,
    amount: 129900,
    status: 'paid',
    periodStart: '2026-01-17T12:00:00Z',
    periodEnd: '2026-02-17T12:00:00Z',
    paidAt: '2026-01-15T12:00:00Z',
    method: 'factus',
    createdAt: '2026-01-14T12:00:00Z',
    ...overrides,
  };
}

export function aDetail(overrides: Partial<BusinessDetail> = {}): BusinessDetail {
  return { business: aBusiness(), events: [anEvent()], invoices: [], ...overrides };
}

export function someCredentials(overrides: Partial<BusinessCredentials> = {}): BusinessCredentials {
  return {
    businessId: 'b9',
    username: 'nuevo',
    temporaryPassword: 'Temp-1234',
    agentToken: 'agent-token-xyz',
    trialEndsAt: '2026-01-30T12:00:00Z',
    ...overrides,
  };
}
