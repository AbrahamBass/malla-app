import { BookingStatus } from './booking';
import { BookingDetail } from './booking-detail';
import { BookingPayment, PaymentMethod } from './booking-payment';

const PAYABLE_STATUSES: readonly BookingStatus[] = ['pending', 'confirmed'];
const CHARGE_LIFETIME_MS = 20 * 60 * 1000;
const MIN_AMOUNT = 1;
const MIN_TRANSFER_AMOUNT = 10_000;

export function canPay(detail: Pick<BookingDetail, 'status' | 'pendingAmount'>): boolean {
  return PAYABLE_STATUSES.includes(detail.status) && detail.pendingAmount > 0;
}

export function isChargeOpen(payment: BookingPayment, now: Date): boolean {
  return (
    payment.status === 'pending' &&
    Date.parse(payment.createdAt) + CHARGE_LIFETIME_MS > now.getTime()
  );
}

export function maxPayable(detail: BookingDetail, now: Date): number {
  const open = detail.payments
    .filter((payment) => isChargeOpen(payment, now))
    .reduce((sum, payment) => sum + payment.amount, 0);
  return Math.max(detail.pendingAmount - open, 0);
}

export function minPayable(method: PaymentMethod): number {
  return method === 'transfer' ? MIN_TRANSFER_AMOUNT : MIN_AMOUNT;
}

export function hasPendingCharge(detail: BookingDetail): boolean {
  return detail.payments.some((payment) => payment.status === 'pending');
}
