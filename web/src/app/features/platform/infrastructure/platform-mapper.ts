import { Business, BusinessAccess, BusinessBlockReason, BusinessStatus } from '../domain/business';
import { BusinessDetail } from '../domain/business-detail';
import { BusinessInvoice, BusinessInvoiceStatus } from '../domain/business-invoice';
import { BusinessDetailDto, BusinessDto, BusinessInvoiceDto } from './platform-dto';

const STATUS: Readonly<Record<BusinessDto['status'], BusinessStatus>> = {
  Active: 'active',
  Suspended: 'suspended',
  Canceled: 'canceled',
};

const ACCESS: Readonly<Record<BusinessDto['access'], BusinessAccess>> = {
  Trial: 'trial',
  Paid: 'paid',
  Grace: 'grace',
  Blocked: 'blocked',
};

const BLOCK_REASON: Readonly<Record<NonNullable<BusinessDto['blockReason']>, BusinessBlockReason>> =
  {
    Unpaid: 'unpaid',
    Suspended: 'suspended',
    Canceled: 'canceled',
  };

const INVOICE_STATUS: Readonly<Record<BusinessInvoiceDto['status'], BusinessInvoiceStatus>> = {
  Pending: 'pending',
  Paid: 'paid',
  Void: 'void',
};

export function toBusiness(dto: BusinessDto): Business {
  return {
    ...dto,
    status: STATUS[dto.status],
    access: ACCESS[dto.access],
    blockReason: dto.blockReason === null ? null : BLOCK_REASON[dto.blockReason],
  };
}

export function toBusinessInvoice(dto: BusinessInvoiceDto): BusinessInvoice {
  return { ...dto, status: INVOICE_STATUS[dto.status] };
}

export function toBusinessDetail(dto: BusinessDetailDto): BusinessDetail {
  return {
    business: toBusiness(dto.business),
    events: dto.events,
    invoices: dto.invoices.map(toBusinessInvoice),
  };
}
