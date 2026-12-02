import { IsoDate } from '../../../shared/domain/iso-date';
import { Booking } from './booking';
import { BookingWindow } from './booking-window';
import { Court } from './court';
import { CourtHours } from './free-hours';
import { NewBooking } from './new-booking';

export abstract class BookingRepository {
  abstract listCourts(): Promise<readonly Court[]>;
  abstract list(window: BookingWindow): Promise<readonly Booking[]>;
  abstract freeHours(date: IsoDate): Promise<readonly CourtHours[]>;
  abstract create(booking: NewBooking): Promise<void>;
  abstract cancel(id: string): Promise<void>;
}
