import { DaySchedule } from '../../../shared/domain/day-schedule';
import { IsoDate, toIsoDate } from '../../../shared/domain/iso-date';
import { MINUTES_PER_HOUR, timeToMinutes } from '../../../shared/domain/time-of-day';
import { HourRange } from './hour-range';

export interface BookableDay {
  readonly date: IsoDate;
  readonly schedule: DaySchedule | undefined;
}

export function bookableHours(day: BookableDay, range: HourRange, now: Date): number[] {
  const { date, schedule } = day;
  const today = toIsoDate(now);
  if (!schedule?.isActive || date < today) {
    return [];
  }
  const opensAt = timeToMinutes(schedule.opensAt);
  const closesAt = timeToMinutes(schedule.closesAt);
  const earliest = date === today ? now.getHours() : 0;
  return Array.from(
    { length: range.endHour - range.startHour },
    (_, offset) => range.startHour + offset,
  ).filter(
    (hour) =>
      hour >= earliest &&
      hour * MINUTES_PER_HOUR >= opensAt &&
      (hour + 1) * MINUTES_PER_HOUR <= closesAt,
  );
}
