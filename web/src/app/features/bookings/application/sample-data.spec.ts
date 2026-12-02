import { startOfWeekIso, toIsoDate } from '../../../shared/domain/iso-date';
import { BOOKING_STATUSES } from '../domain/booking';
import { createSampleBookings, createSampleCourts } from './sample-data';

describe('sample data', () => {
  const today = new Date(2026, 9, 8);
  const courts = createSampleCourts();
  const bookings = createSampleBookings(today);

  it('has courts with unique ids and colors', () => {
    expect(new Set(courts.map((court) => court.id)).size).toBe(courts.length);
    expect(new Set(courts.map((court) => court.colorIndex)).size).toBe(courts.length);
  });

  it('only books existing courts with unique booking ids', () => {
    const courtIds = courts.map((court) => court.id);

    expect(bookings.every((booking) => courtIds.includes(booking.courtId))).toBe(true);
    expect(new Set(bookings.map((booking) => booking.id)).size).toBe(bookings.length);
  });

  it('places the bookings around the week of the given day', () => {
    const monday = startOfWeekIso(toIsoDate(today));

    expect(bookings.some((booking) => booking.date === monday)).toBe(true);
    expect(bookings.every((booking) => booking.date >= monday)).toBe(true);
  });

  it('uses every booking status at least once', () => {
    const used = new Set(bookings.map((booking) => booking.status));

    expect(BOOKING_STATUSES.every((status) => used.has(status))).toBe(true);
  });

  it('has valid time ranges', () => {
    expect(bookings.every((booking) => booking.from < booking.to)).toBe(true);
  });
});
