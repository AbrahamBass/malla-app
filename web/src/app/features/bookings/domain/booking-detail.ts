import { IsoDate } from '../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { BookingStatus } from './booking';
import { BookingPayment } from './booking-payment';

export interface BookingDetail {
  readonly id: string;
  readonly courtId: string;
  readonly date: IsoDate;
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
  readonly status: BookingStatus;
  readonly total: number;
  readonly paidAmount: number;
  readonly pendingAmount: number;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly payments: readonly BookingPayment[];
}
