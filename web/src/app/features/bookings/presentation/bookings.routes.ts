import { Routes } from '@angular/router';
import { BookingCalendarState } from '../application/booking-calendar-state';
import { NewBookingState } from '../application/new-booking-state';
import { BookingRepository } from '../domain/booking-repository';
import { BookingHttpRepository } from '../infrastructure/booking-http-repository';
import { CalendarPage } from './calendar-page/calendar-page';

export const bookingsRoutes: Routes = [
  {
    path: '',
    component: CalendarPage,
    providers: [
      BookingCalendarState,
      NewBookingState,
      { provide: BookingRepository, useClass: BookingHttpRepository },
    ],
  },
];
