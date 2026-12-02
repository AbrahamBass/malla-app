import { Weekday, WEEKDAYS } from './weekday';

export type IsoDate = `${number}-${number}-${number}`;

const DATE_PART_LENGTH = 2;
const DAYS_PER_WEEK = 7;

function padDatePart(value: number): string {
  return String(value).padStart(DATE_PART_LENGTH, '0');
}

export function toIsoDate(date: Date): IsoDate {
  const month = padDatePart(date.getMonth() + 1);
  const day = padDatePart(date.getDate());
  return `${date.getFullYear()}-${month}-${day}` as IsoDate;
}

export function fromIsoDate(isoDate: IsoDate): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isPastDate(date: Date, today: Date = new Date()): boolean {
  return toIsoDate(date) < toIsoDate(today);
}

export function isFutureDate(date: Date, today: Date = new Date()): boolean {
  return toIsoDate(date) > toIsoDate(today);
}

export function isoDateInDays(days: number, from: Date = new Date()): IsoDate {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function addDaysToIso(date: IsoDate, days: number): IsoDate {
  return isoDateInDays(days, fromIsoDate(date));
}

export function weekdayOfIso(date: IsoDate): Weekday {
  const sundayFirstIndex = fromIsoDate(date).getDay();
  return WEEKDAYS[(sundayFirstIndex + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK];
}

export function startOfWeekIso(date: IsoDate): IsoDate {
  return addDaysToIso(date, -WEEKDAYS.indexOf(weekdayOfIso(date)));
}

export function toggleDate(selected: readonly IsoDate[], date: IsoDate): IsoDate[] {
  if (selected.includes(date)) {
    return selected.filter((current) => current !== date);
  }
  return [...selected, date].sort();
}
