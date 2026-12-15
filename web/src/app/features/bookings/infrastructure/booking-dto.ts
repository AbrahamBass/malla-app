import { IsoDate } from '../../../shared/domain/iso-date';

export type BookingStatusDto = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'noShow';

export type PaymentMethodDto = 'cash' | 'cardTerminal' | 'transfer';

export type PaymentStatusDto = 'pending' | 'paid' | 'failed' | 'needsReview';

export interface BookingDto {
  readonly id: string;
  readonly courtId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly status: BookingStatusDto;
  readonly totalPrice: number;
  readonly customerName: string;
  readonly isClass?: boolean;
}

export interface CourtDto {
  readonly id: string;
  readonly name: string;
  readonly category: string;
}

export interface BookingPaymentDto {
  readonly id: string;
  readonly method: PaymentMethodDto;
  readonly amount: number;
  readonly status: PaymentStatusDto;
  readonly createdAt: string;
  readonly paidAt: string | null;
  readonly qr: string | null;
  readonly brebKey: string | null;
}

export interface BookingDetailDto {
  readonly id: string;
  readonly courtId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly status: BookingStatusDto;
  readonly totalPrice: number;
  readonly paidAmount: number;
  readonly pendingAmount: number;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly payments: readonly BookingPaymentDto[];
}

export interface CustomerSummaryDto {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
}

export interface CustomerPageDto {
  readonly items: readonly CustomerSummaryDto[];
  readonly total: number;
}
