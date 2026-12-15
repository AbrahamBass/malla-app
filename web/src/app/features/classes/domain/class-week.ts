import { addDaysToIso, IsoDate, startOfWeekIso } from '../../../shared/domain/iso-date';
import { ClassSession } from './class-session';

const DAYS_PER_WEEK = 7;
const LAST_DAY_OFFSET = 6;

export interface WeekRange {
  readonly from: IsoDate;
  readonly to: IsoDate;
}

export interface ClassDay {
  readonly date: IsoDate;
  readonly sessions: readonly ClassSession[];
}

export function weekRangeOf(date: IsoDate): WeekRange {
  const from = startOfWeekIso(date);
  return { from, to: addDaysToIso(from, LAST_DAY_OFFSET) };
}

export function shiftWeek(date: IsoDate, weeks: number): IsoDate {
  return addDaysToIso(date, weeks * DAYS_PER_WEEK);
}

function bySchedule(first: ClassSession, second: ClassSession): number {
  return first.date.localeCompare(second.date) || first.startHour - second.startHour;
}

export function groupByDay(sessions: readonly ClassSession[]): readonly ClassDay[] {
  const days = new Map<IsoDate, ClassSession[]>();
  for (const session of [...sessions].sort(bySchedule)) {
    days.set(session.date, [...(days.get(session.date) ?? []), session]);
  }
  return Array.from(days, ([date, daySessions]) => ({ date, sessions: daySessions }));
}
