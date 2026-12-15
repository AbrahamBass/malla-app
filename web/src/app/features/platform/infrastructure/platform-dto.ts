import { BusinessEventType } from '../domain/business-event';

export interface BusinessDto {
  readonly id: string;
  readonly name: string;
  readonly ownerUsername: string | null;
  readonly createdAt: string;
  readonly status: 'Active' | 'Suspended' | 'Canceled';
  readonly access: 'Trial' | 'Paid' | 'Grace' | 'Blocked';
  readonly blockReason: 'Unpaid' | 'Suspended' | 'Canceled' | null;
  readonly validUntil: string | null;
  readonly blockedAt: string | null;
  readonly daysLeft: number;
  readonly monthlyPrice: number;
  readonly hasPaid: boolean;
  readonly listing?: 'NotPublished' | 'Published' | 'Hidden';
}

export interface BusinessEventDto {
  readonly type: BusinessEventType;
  readonly detail: string | null;
  readonly actor: string;
  readonly occurredAt: string;
}

export interface BusinessInvoiceDto {
  readonly id: string;
  readonly sequence: number;
  readonly amount: number;
  readonly status: 'Pending' | 'Paid' | 'Void';
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly paidAt: string | null;
  readonly method: 'factus' | 'manual' | null;
  readonly createdAt: string;
}

export interface BusinessDetailDto {
  readonly business: BusinessDto;
  readonly events: readonly BusinessEventDto[];
  readonly invoices: readonly BusinessInvoiceDto[];
}
