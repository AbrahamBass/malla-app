import { BookingStatus } from '../domain/booking';

export interface StatusAppearance {
  readonly icon: string;
  readonly color: string;
}

export const STATUS_APPEARANCE: Readonly<Record<BookingStatus, StatusAppearance>> = {
  pending: { icon: 'booking-pending', color: 'warning' },
  confirmed: { icon: 'booking-confirmed', color: 'blue' },
  completed: { icon: 'booking-completed', color: 'success' },
  cancelled: { icon: 'booking-cancelled', color: 'error' },
  no_show: { icon: 'booking-no-show', color: 'purple' },
};
