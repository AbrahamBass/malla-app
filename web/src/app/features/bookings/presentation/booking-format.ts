import { formatTime } from '../../../shared/ui/format-hour';
import { Booking, BookingStatus } from '../domain/booking';
import { Court } from '../domain/court';

const COURT_COLOR_COUNT = 6;

export const CLASS_LABEL = 'Clase';
export const CLASS_COLOR = 'var(--class-color)';

export const STATUS_LABELS: Readonly<Record<BookingStatus, string>> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
  no_show: 'No asistió',
};

export function courtColor(court: Court): string {
  const index = ((court.colorIndex - 1) % COURT_COLOR_COUNT) + 1;
  return `var(--court-color-${index})`;
}

export function describeTimes(booking: Pick<Booking, 'from' | 'to'>): string {
  return `${formatTime(booking.from)} – ${formatTime(booking.to)}`;
}

export function holdColor(booking: Booking, court: Court): string {
  return booking.isClass ? CLASS_COLOR : courtColor(court);
}

export function describeBooking(booking: Booking, court: Court): string {
  const status = STATUS_LABELS[booking.status];
  const description = `${booking.customerName}, ${court.name}, ${describeTimes(booking)}, ${status}`;
  return booking.isClass ? `${CLASS_LABEL}, ${description}` : description;
}
