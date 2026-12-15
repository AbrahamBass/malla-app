import { toTimeOfDay } from '../../../shared/domain/time-of-day';
import { Booking, BookingStatus } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { BookingDetail } from '../domain/booking-detail';
import {
  BookingPayment,
  NewPayment,
  PaymentMethod,
  PaymentStatus,
} from '../domain/booking-payment';
import { Court } from '../domain/court';
import { CustomerPage } from '../domain/customer';
import { NewBooking } from '../domain/new-booking';
import {
  BookingDetailDto,
  BookingDto,
  BookingPaymentDto,
  BookingStatusDto,
  CourtDto,
  CustomerPageDto,
  PaymentMethodDto,
  PaymentStatusDto,
} from './booking-dto';

const METHOD_DTOS: Record<PaymentMethod, PaymentMethodDto> = {
  cash: 'cash',
  card_terminal: 'cardTerminal',
  transfer: 'transfer',
};

const METHODS: Record<PaymentMethodDto, PaymentMethod> = {
  cash: 'cash',
  cardTerminal: 'card_terminal',
  transfer: 'transfer',
};

const PAYMENT_STATUSES: Record<PaymentStatusDto, PaymentStatus> = {
  pending: 'pending',
  paid: 'paid',
  failed: 'failed',
  needsReview: 'needs_review',
};

const IMAGE_SOURCE = /^(data:|https?:)/;

function toStatus(status: BookingStatusDto): BookingStatus {
  return status === 'noShow' ? 'no_show' : status;
}

function toImageSource(qr: string | null): string | null {
  if (!qr) {
    return null;
  }
  return IMAGE_SOURCE.test(qr) ? qr : `data:image/png;base64,${qr}`;
}

export function toBooking(dto: BookingDto): Booking {
  return {
    id: dto.id,
    courtId: dto.courtId,
    customerName: dto.customerName,
    date: dto.date,
    from: toTimeOfDay({ hours: dto.startHour, minutes: 0 }),
    to: toTimeOfDay({ hours: dto.endHour, minutes: 0 }),
    status: toStatus(dto.status),
    total: dto.totalPrice,
    isClass: dto.isClass ?? false,
  };
}

export function toBookingPayment(dto: BookingPaymentDto): BookingPayment {
  return {
    id: dto.id,
    method: METHODS[dto.method],
    amount: dto.amount,
    status: PAYMENT_STATUSES[dto.status],
    createdAt: dto.createdAt,
    paidAt: dto.paidAt,
    qr: toImageSource(dto.qr),
    brebKey: dto.brebKey,
  };
}

export function toBookingDetail(dto: BookingDetailDto): BookingDetail {
  return {
    id: dto.id,
    courtId: dto.courtId,
    date: dto.date,
    from: toTimeOfDay({ hours: dto.startHour, minutes: 0 }),
    to: toTimeOfDay({ hours: dto.endHour, minutes: 0 }),
    status: toStatus(dto.status),
    total: dto.totalPrice,
    paidAmount: dto.paidAmount,
    pendingAmount: dto.pendingAmount,
    customerName: dto.customerName,
    customerPhone: dto.customerPhone,
    payments: dto.payments.map(toBookingPayment),
  };
}

export function toCustomerPage(dto: CustomerPageDto): CustomerPage {
  return {
    items: dto.items.map(({ id, fullName, phone }) => ({ id, fullName, phone })),
    total: dto.total,
  };
}

export function toCourt({ id, name, category }: CourtDto, position: number): Court {
  return { id, name, category, colorIndex: position + 1 };
}

export function toNewPaymentDto({ method, amount }: NewPayment) {
  return { method: METHOD_DTOS[method], amount };
}

export function toNewBookingDto({ payment, ...booking }: NewBooking) {
  return { ...booking, payment: payment && toNewPaymentDto(payment) };
}

export function toStatusDto(status: StatusChange): BookingStatusDto {
  return status === 'no_show' ? 'noShow' : status;
}
