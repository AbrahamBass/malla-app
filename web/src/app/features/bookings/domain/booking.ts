import { IsoDate } from '../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../shared/domain/time-of-day';

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Booking {
  readonly id: string;
  readonly courtId: string;
  readonly customerName: string;
  readonly date: IsoDate;
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
  readonly status: BookingStatus;
  readonly total: number;
  readonly isClass: boolean;
}
