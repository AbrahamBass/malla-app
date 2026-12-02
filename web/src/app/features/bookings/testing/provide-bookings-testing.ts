import { EnvironmentProviders, Provider, signal } from '@angular/core';
import { OpeningHours } from '../../../core/opening-hours';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { WEEKDAYS } from '../../../shared/domain/weekday';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { BookingCalendarState } from '../application/booking-calendar-state';
import { INITIAL_BOOKINGS, INITIAL_COURTS } from '../application/sample-data';
import { Booking } from '../domain/booking';
import { Court } from '../domain/court';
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
    BookingCalendarState,
    { provide: INITIAL_COURTS, useValue: courts },
    { provide: INITIAL_BOOKINGS, useValue: options.bookings ?? [] },
    { provide: OpeningHours, useValue: { week: signal(options.week ?? aWeek()) } },
  ];
}
