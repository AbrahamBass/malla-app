import { Routes } from '@angular/router';
import { BookingCalendarState } from '../application/booking-calendar-state';
import { CalendarPage } from './calendar-page/calendar-page';

export const bookingsRoutes: Routes = [
  { path: '', component: CalendarPage, providers: [BookingCalendarState] },
];
