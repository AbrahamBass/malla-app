import { DaySchedule } from '../../../shared/domain/day-schedule';
import { Weekday } from '../../../shared/domain/weekday';

export function replicateDay(week: readonly DaySchedule[], source: Weekday): DaySchedule[] {
  const origin = week.find((day) => day.weekday === source);
  if (!origin) {
    return [...week];
  }
  const { isActive, opensAt, closesAt } = origin;
  return week.map((day) => ({ ...day, isActive, opensAt, closesAt }));
}
