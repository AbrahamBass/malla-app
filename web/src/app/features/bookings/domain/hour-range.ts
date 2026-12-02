import { DaySchedule } from '../../../shared/domain/day-schedule';
import { isValidRange, MINUTES_PER_HOUR, timeToMinutes } from '../../../shared/domain/time-of-day';

export interface HourRange {
  readonly startHour: number;
  readonly endHour: number;
}

export interface ClosedPart {
  readonly topPercent: number;
  readonly heightPercent: number;
}

export const DEFAULT_HOUR_RANGE: HourRange = { startHour: 8, endHour: 22 };

const FULL_PERCENT = 100;
const HOURS_PER_DAY = 24;

function isOpen(day: DaySchedule): boolean {
  return day.isActive && isValidRange(day.opensAt, day.closesAt);
}

export function visibleHourRange(week: readonly DaySchedule[]): HourRange {
  const openDays = week.filter(isOpen);
  if (openDays.length === 0) {
    return DEFAULT_HOUR_RANGE;
  }
  const earliest = Math.min(...openDays.map((day) => timeToMinutes(day.opensAt)));
  const latest = Math.max(...openDays.map((day) => timeToMinutes(day.closesAt)));
  return {
    startHour: Math.floor(earliest / MINUTES_PER_HOUR),
    endHour: Math.min(Math.ceil(latest / MINUTES_PER_HOUR), HOURS_PER_DAY),
  };
}

export function closedParts(day: DaySchedule | undefined, range: HourRange): ClosedPart[] {
  const wholeDay: ClosedPart = { topPercent: 0, heightPercent: FULL_PERCENT };
  if (!day || !isOpen(day)) {
    return [wholeDay];
  }
  const rangeStart = range.startHour * MINUTES_PER_HOUR;
  const rangeMinutes = (range.endHour - range.startHour) * MINUTES_PER_HOUR;
  const opensAt = ((timeToMinutes(day.opensAt) - rangeStart) / rangeMinutes) * FULL_PERCENT;
  const closesAt = ((timeToMinutes(day.closesAt) - rangeStart) / rangeMinutes) * FULL_PERCENT;
  const parts: ClosedPart[] = [];
  if (opensAt > 0) {
    parts.push({ topPercent: 0, heightPercent: opensAt });
  }
  if (closesAt < FULL_PERCENT) {
    parts.push({ topPercent: closesAt, heightPercent: FULL_PERCENT - closesAt });
  }
  return parts;
}
