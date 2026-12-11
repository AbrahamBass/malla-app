import { fromIsoDate } from '../../../shared/domain/iso-date';
import { splitTime } from '../../../shared/domain/time-of-day';
import { Booking, BookingStatus } from './booking';

export type StatusChange = Exclude<BookingStatus, 'pending'>;

export function hasStarted(booking: Booking, now: Date): boolean {
  const start = fromIsoDate(booking.date);
  const { hours, minutes } = splitTime(booking.from);
  start.setHours(hours, minutes, 0, 0);
  return start <= now;
}

export function availableChanges(booking: Booking, now: Date): readonly StatusChange[] {
  if (booking.status === 'pending') {
    return ['confirmed', 'cancelled'];
  }
  if (booking.status !== 'confirmed') {
    return [];
  }
  return hasStarted(booking, now) ? ['completed', 'no_show', 'cancelled'] : ['cancelled'];
}
