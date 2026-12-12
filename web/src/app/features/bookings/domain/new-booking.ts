import { IsoDate } from '../../../shared/domain/iso-date';
import { NewPayment } from './booking-payment';

export interface NewBooking {
  readonly courtId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly payment: NewPayment | null;
}
