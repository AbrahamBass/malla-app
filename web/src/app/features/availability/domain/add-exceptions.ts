import { AvailabilityException, ExceptionRule } from './availability-exception';
import { IsoDate } from '../../../shared/domain/iso-date';

const DAY_START = '00:00';

function startOf(exception: AvailabilityException): string {
  return exception.kind === 'time_range' ? exception.from : DAY_START;
}

function compareExceptions(a: AvailabilityException, b: AvailabilityException): number {
  return a.date.localeCompare(b.date) || startOf(a).localeCompare(startOf(b));
}

function isBlockedAllDay(list: readonly AvailabilityException[], date: IsoDate): boolean {
  return list.some((exception) => exception.date === date && exception.kind === 'full_day');
}

function hasSameRange(
  list: readonly AvailabilityException[],
  date: IsoDate,
  rule: Extract<ExceptionRule, { kind: 'time_range' }>,
): boolean {
  return list.some(
    (exception) =>
      exception.kind === 'time_range' &&
      exception.date === date &&
      exception.from === rule.from &&
      exception.to === rule.to,
  );
}

function addToDate(
  list: readonly AvailabilityException[],
  date: IsoDate,
  rule: ExceptionRule,
): readonly AvailabilityException[] {
  if (isBlockedAllDay(list, date)) {
    return list;
  }
  if (rule.kind === 'full_day') {
    return [...list.filter((exception) => exception.date !== date), { kind: 'full_day', date }];
  }
  if (hasSameRange(list, date, rule)) {
    return list;
  }
  return [...list, { kind: 'time_range', date, from: rule.from, to: rule.to }];
}

export function addExceptions(
  existing: readonly AvailabilityException[],
  dates: readonly IsoDate[],
  rule: ExceptionRule,
): AvailabilityException[] {
  const merged = dates.reduce((list, date) => addToDate(list, date, rule), existing);
  return [...merged].sort(compareExceptions);
}
