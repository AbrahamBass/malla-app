import { formatDate } from '@angular/common';

const DATE_LOCALE = 'es';
const DAY_FORMAT = "d 'de' MMMM";
const FULL_DAY_FORMAT = "d 'de' MMMM 'de' y";
const MOMENT_FORMAT = "d 'de' MMMM 'a las' h:mm a";

export function formatDay(isoDate: string): string {
  return formatDate(isoDate, DAY_FORMAT, DATE_LOCALE);
}

export function formatFullDay(isoDate: string): string {
  return formatDate(isoDate, FULL_DAY_FORMAT, DATE_LOCALE);
}

export function formatMoment(isoDate: string): string {
  return formatDate(isoDate, MOMENT_FORMAT, DATE_LOCALE);
}

export function formatDays(count: number): string {
  return count === 1 ? '1 día' : `${count} días`;
}
