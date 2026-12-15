import { formatPrice } from '../../../shared/ui/format-price';
import { formatFullDay, formatMoment } from '../../../shared/ui/format-date';
import { toAccessLabel } from '../domain/business-access';
import { BusinessDetail } from '../domain/business-detail';
import { BusinessEvent, findReviewEvents, needsReview } from '../domain/business-event';
import { BusinessInvoice } from '../domain/business-invoice';
import {
  canExtendTrial,
  canHideListing,
  canReactivate,
  canRegisterPayment,
  canShowListing,
  canSuspend,
} from '../domain/business-rules';
import { formatDaysLeft, NO_VALUE } from './business-row';
import {
  ACCESS_TAGS,
  EVENT_LABELS,
  INVOICE_METHOD_LABELS,
  INVOICE_STATUS_TAGS,
  LISTING_TAGS,
  TagLabel,
} from './platform-labels';

export interface EventRow {
  readonly label: string;
  readonly color: string;
  readonly detail: string | null;
  readonly actor: string;
  readonly when: string;
  readonly needsReview: boolean;
}

export interface InvoiceRow {
  readonly id: string;
  readonly sequence: number;
  readonly amount: string;
  readonly status: TagLabel;
  readonly period: string;
  readonly paidAt: string;
  readonly method: string;
}

export interface DetailView {
  readonly name: string;
  readonly ownerUsername: string;
  readonly access: TagLabel;
  readonly listing: TagLabel;
  readonly price: string;
  readonly validUntil: string;
  readonly blockedAt: string;
  readonly daysLeft: string;
  readonly canExtendTrial: boolean;
  readonly canSuspend: boolean;
  readonly canReactivate: boolean;
  readonly canRegisterPayment: boolean;
  readonly canHideListing: boolean;
  readonly canShowListing: boolean;
  readonly reviewCount: number;
  readonly events: readonly EventRow[];
  readonly invoices: readonly InvoiceRow[];
}

function toDay(isoDate: string | null): string {
  return isoDate ? formatFullDay(isoDate) : NO_VALUE;
}

function toEventRow(event: BusinessEvent): EventRow {
  const { label, color } = EVENT_LABELS[event.type];
  return {
    label,
    color,
    detail: event.detail,
    actor: event.actor,
    when: formatMoment(event.occurredAt),
    needsReview: needsReview(event),
  };
}

function toInvoiceRow(invoice: BusinessInvoice): InvoiceRow {
  const hasPeriod = invoice.periodStart !== null && invoice.periodEnd !== null;
  return {
    id: invoice.id,
    sequence: invoice.sequence,
    amount: formatPrice(invoice.amount),
    status: INVOICE_STATUS_TAGS[invoice.status],
    period: hasPeriod ? `${toDay(invoice.periodStart)} al ${toDay(invoice.periodEnd)}` : NO_VALUE,
    paidAt: toDay(invoice.paidAt),
    method: invoice.method ? INVOICE_METHOD_LABELS[invoice.method] : NO_VALUE,
  };
}

function newestFirst(events: readonly BusinessEvent[]): readonly BusinessEvent[] {
  return [...events].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
}

export function toDetailView(detail: BusinessDetail): DetailView {
  const { business } = detail;
  return {
    name: business.name,
    ownerUsername: business.ownerUsername ?? NO_VALUE,
    access: ACCESS_TAGS[toAccessLabel(business)],
    listing: LISTING_TAGS[business.listing],
    price: formatPrice(business.monthlyPrice),
    validUntil: toDay(business.validUntil),
    blockedAt: toDay(business.blockedAt),
    daysLeft: formatDaysLeft(business),
    canExtendTrial: canExtendTrial(business),
    canSuspend: canSuspend(business),
    canReactivate: canReactivate(business),
    canRegisterPayment: canRegisterPayment(business),
    canHideListing: canHideListing(business),
    canShowListing: canShowListing(business),
    reviewCount: findReviewEvents(detail.events).length,
    events: newestFirst(detail.events).map(toEventRow),
    invoices: detail.invoices.map(toInvoiceRow),
  };
}
