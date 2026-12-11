import { toTimeOfDay } from '../../../shared/domain/time-of-day';
import { Booking } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { Court } from '../domain/court';
import { ManualPaymentMethod, NewBooking } from '../domain/new-booking';
import { BookingDto, BookingStatusDto, CourtDto } from './booking-dto';

const PAYMENT_METHODS: Record<ManualPaymentMethod, string> = {
  cash: 'cash',
  card_terminal: 'cardTerminal',
  transfer: 'transfer',
};

export function toBooking(dto: BookingDto): Booking {
  return {
    id: dto.id,
    courtId: dto.courtId,
    customerName: dto.customerName,
    date: dto.date,
    from: toTimeOfDay({ hours: dto.startHour, minutes: 0 }),
    to: toTimeOfDay({ hours: dto.endHour, minutes: 0 }),
    status: dto.status === 'noShow' ? 'no_show' : dto.status,
    total: dto.totalPrice,
  };
}

export function toCourt({ id, name, category }: CourtDto, position: number): Court {
  return { id, name, category, colorIndex: position + 1 };
}

export function toNewBookingDto({ payment, ...booking }: NewBooking) {
  return {
    ...booking,
    payment: payment && { ...payment, method: PAYMENT_METHODS[payment.method] },
  };
}

export function toStatusDto(status: StatusChange): BookingStatusDto {
  return status === 'no_show' ? 'noShow' : status;
}
