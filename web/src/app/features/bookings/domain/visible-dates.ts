import { addDaysToIso, IsoDate, startOfWeekIso } from '../../../shared/domain/iso-date';
import { CalendarMode } from './calendar-mode';

export type ShiftDirection = 'previous' | 'next';

const DAYS_PER_WEEK = 7;

export function visibleDates(mode: CalendarMode, selectedDate: IsoDate): IsoDate[] {
  if (mode === 'day') {
    return [selectedDate];
  }
  const monday = startOfWeekIso(selectedDate);
  return Array.from({ length: DAYS_PER_WEEK }, (_, offset) => addDaysToIso(monday, offset));
}

export function shiftSelection(
  mode: CalendarMode,
  date: IsoDate,
  direction: ShiftDirection,
): IsoDate {
  const step = mode === 'week' ? DAYS_PER_WEEK : 1;
  return addDaysToIso(date, direction === 'next' ? step : -step);
}
