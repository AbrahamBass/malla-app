import { IsoDate } from '../../../shared/domain/iso-date';
import { Booking } from './booking';
import { StatusChange } from './booking-actions';
import { BookingDetail } from './booking-detail';
import { BookingPayment, NewPayment } from './booking-payment';
import { BookingWindow } from './booking-window';
import { Court } from './court';
import { CustomerPage, CustomerQuery } from './customer';
import { CourtHours } from './free-hours';
import { NewBooking } from './new-booking';

export abstract class BookingRepository {
  abstract listCourts(): Promise<readonly Court[]>;
  abstract list(window: BookingWindow): Promise<readonly Booking[]>;
  abstract freeHours(date: IsoDate): Promise<readonly CourtHours[]>;
  abstract create(booking: NewBooking): Promise<void>;
  abstract changeStatus(id: string, status: StatusChange): Promise<void>;
  abstract searchCustomers(query: CustomerQuery): Promise<CustomerPage>;
  abstract detail(id: string): Promise<BookingDetail>;
  abstract addPayment(id: string, payment: NewPayment): Promise<BookingPayment>;
}
