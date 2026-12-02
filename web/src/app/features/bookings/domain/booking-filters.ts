import { IsoDate } from '../../../shared/domain/iso-date';
import { Booking } from './booking';

export function filterBookings(
  bookings: readonly Booking[],
  dates: readonly IsoDate[],
  courtIds: readonly string[],
): Booking[] {
  return bookings.filter(
    (booking) => dates.includes(booking.date) && courtIds.includes(booking.courtId),
  );
}

export function datesWithBookings(
  bookings: readonly Booking[],
  courtIds: readonly string[],
): IsoDate[] {
  const dates = bookings
    .filter((booking) => courtIds.includes(booking.courtId))
    .map((booking) => booking.date);
  return [...new Set(dates)].sort();
}
