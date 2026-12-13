import { Charge } from '../domain/charge';
import { Invoice, InvoiceStatus } from '../domain/invoice';
import { Access, BlockReason, Subscription, SubscriptionStatus } from '../domain/subscription';
import { ChargeDto, InvoiceDto, SubscriptionDto } from './subscription-dto';

const ACCESS: Readonly<Record<SubscriptionDto['access'], Access>> = {
  Trial: 'trial',
  Paid: 'paid',
  Grace: 'grace',
  Blocked: 'blocked',
};

const STATUS: Readonly<Record<SubscriptionDto['status'], SubscriptionStatus>> = {
  Active: 'active',
  Suspended: 'suspended',
  Canceled: 'canceled',
};

const BLOCK_REASON: Readonly<Record<NonNullable<SubscriptionDto['blockReason']>, BlockReason>> = {
  Unpaid: 'unpaid',
  Suspended: 'suspended',
  Canceled: 'canceled',
};

const INVOICE_STATUS: Readonly<Record<InvoiceDto['status'], InvoiceStatus>> = {
  Pending: 'pending',
  Paid: 'paid',
  Void: 'void',
};

export function toSubscription(dto: SubscriptionDto): Subscription {
  return {
    ...dto,
    access: ACCESS[dto.access],
    status: STATUS[dto.status],
    blockReason: dto.blockReason === null ? null : BLOCK_REASON[dto.blockReason],
  };
}

export function toCharge(dto: ChargeDto): Charge {
  return { ...dto };
}

export function toInvoice(dto: InvoiceDto): Invoice {
  return { ...dto, status: INVOICE_STATUS[dto.status] };
}
