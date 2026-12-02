import { InjectionToken } from '@angular/core';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { WEEKDAYS } from '../../../shared/domain/weekday';

export function createInitialWeek(): readonly DaySchedule[] {
  return WEEKDAYS.map((weekday) => ({
    weekday,
    isActive: weekday !== 'sunday',
    opensAt: '08:00',
    closesAt: '22:00',
  }));
}

export const INITIAL_WEEK_SCHEDULE = new InjectionToken<readonly DaySchedule[]>(
  'INITIAL_WEEK_SCHEDULE',
  { factory: createInitialWeek },
);
