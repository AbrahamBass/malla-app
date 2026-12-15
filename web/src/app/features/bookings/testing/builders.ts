import { Booking } from '../domain/booking';
import { BookingDetail } from '../domain/booking-detail';
import { BookingPayment } from '../domain/booking-payment';
import { Court } from '../domain/court';
import { CustomerSummary } from '../domain/customer';

export function aBooking(changes: Partial<Booking> = {}): Booking {
  return {
    id: 'booking-1',
    courtId: 'court-1',
    customerName: 'Laura Gómez',
    date: '2026-10-08',
    from: '18:00',
    to: '19:00',
    status: 'confirmed',
    total: 80000,
    isClass: false,
    ...changes,
  };
}

export function aCourt(changes: Partial<Court> = {}): Court {
  return { id: 'court-1', name: 'Cancha 1', category: 'Fútbol', colorIndex: 1, ...changes };
}

export function aCustomer(changes: Partial<CustomerSummary> = {}): CustomerSummary {
  return { id: 'customer-1', fullName: 'Ana Torres', phone: '3001234567', ...changes };
}

export function aPayment(changes: Partial<BookingPayment> = {}): BookingPayment {
  return {
    id: 'payment-1',
    method: 'cash',
    amount: 30000,
    status: 'paid',
    createdAt: '2026-10-08T15:00:00.000Z',
    paidAt: '2026-10-08T15:00:00.000Z',
    qr: null,
    brebKey: null,
    ...changes,
  };
}

export function aBookingDetail(changes: Partial<BookingDetail> = {}): BookingDetail {
  return {
    id: 'booking-1',
    courtId: 'court-1',
    date: '2026-10-08',
    from: '18:00',
    to: '19:00',
    status: 'confirmed',
    total: 80000,
    paidAmount: 0,
    pendingAmount: 80000,
    customerName: 'Laura Gómez',
    customerPhone: '3109876543',
    payments: [],
    ...changes,
  };
}
