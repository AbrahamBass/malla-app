import { MINUTES_PER_HOUR, TimeOfDay, timeToMinutes } from '../../../shared/domain/time-of-day';
import { HourRange } from './hour-range';

export interface Position {
  readonly topPercent: number;
  readonly heightPercent: number;
}

const FULL_PERCENT = 100;

function clampPercent(value: number): number {
  return Math.min(Math.max(value, 0), FULL_PERCENT);
}

export function positionOf(
  item: { readonly from: TimeOfDay; readonly to: TimeOfDay },
  range: HourRange,
): Position {
  const rangeStart = range.startHour * MINUTES_PER_HOUR;
  const rangeMinutes = (range.endHour - range.startHour) * MINUTES_PER_HOUR;
  const top = clampPercent(((timeToMinutes(item.from) - rangeStart) / rangeMinutes) * FULL_PERCENT);
  const bottom = clampPercent(
    ((timeToMinutes(item.to) - rangeStart) / rangeMinutes) * FULL_PERCENT,
  );
  return { topPercent: top, heightPercent: bottom - top };
}
