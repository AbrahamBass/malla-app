import { CopyOutline, SearchOutline, UserAddOutline } from '@ant-design/icons-angular/icons';
import { EnvironmentProviders, Provider, signal } from '@angular/core';
import { OpeningHours } from '../../../core/opening-hours';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { WEEKDAYS } from '../../../shared/domain/weekday';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { BookingCalendarState } from '../application/booking-calendar-state';
import { INITIAL_BOOKINGS, INITIAL_COURTS } from '../application/initial-calendar';
import { BookingDetailState } from '../application/booking-detail-state';
import { NewBookingState } from '../application/new-booking-state';
import { BookingRepository } from '../domain/booking-repository';
import { FakeBookingRepository } from './fake-booking-repository';
import { Booking } from '../domain/booking';
import { Court } from '../domain/court';
import { BOOKING_ICONS } from '../presentation/booking-icons';
import { aCourt } from './builders';

export const TEST_TODAY = new Date(2026, 9, 8, 10, 0);

export function aWeek(changes: Partial<Record<string, Partial<DaySchedule>>> = {}): DaySchedule[] {
  return WEEKDAYS.map((weekday) => ({
    weekday,
    isActive: weekday !== 'sunday',
    opensAt: '08:00',
    closesAt: '22:00',
    ...changes[weekday],
  }));
}

export function provideBookingsTesting(
  options: {
    readonly bookings?: readonly Booking[];
    readonly courts?: readonly Court[];
    readonly week?: readonly DaySchedule[];
  } = {},
): (Provider | EnvironmentProviders)[] {
  const courts = options.courts ?? [
    aCourt(),
    aCourt({ id: 'court-2', name: 'Cancha 2', colorIndex: 2 }),
  ];
  return [
    ...provideUiTesting(),
    provideNzIcons([...BOOKING_ICONS, CopyOutline, SearchOutline, UserAddOutline]),
    BookingCalendarState,
    BookingDetailState,
    NewBookingState,
    {
      provide: BookingRepository,
      useValue: new FakeBookingRepository(courts, options.bookings ?? []),
    },
    { provide: INITIAL_COURTS, useValue: courts },
    { provide: INITIAL_BOOKINGS, useValue: options.bookings ?? [] },
    {
      provide: OpeningHours,
      useValue: { week: signal(options.week ?? aWeek()), load: async () => undefined },
    },
  ];
}
