import { DaySchedule } from '../../../shared/domain/day-schedule';
import { isValidRange } from '../../../shared/domain/time-of-day';
import { Weekday } from '../../../shared/domain/weekday';

export type DayChanges = Partial<Omit<DaySchedule, 'weekday'>>;

export function isDayScheduleValid(day: DaySchedule): boolean {
  return !day.isActive || isValidRange(day.opensAt, day.closesAt);
}

export function updateDay(
  week: readonly DaySchedule[],
  weekday: Weekday,
  changes: DayChanges,
): DaySchedule[] {
  return week.map((day) => (day.weekday === weekday ? { ...day, ...changes } : day));
}
