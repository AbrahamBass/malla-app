import { fromIsoDate, IsoDate } from '../../../shared/domain/iso-date';
import { CalendarMode } from '../domain/calendar-mode';

const LOCALE = 'es';
const DAY_MONTH: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
const FULL_DAY: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};
const MONTH_YEAR: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeVisibleRange(mode: CalendarMode, dates: readonly IsoDate[]): string {
  const first = fromIsoDate(dates[0]);
  if (mode === 'day') {
    return capitalize(new Intl.DateTimeFormat(LOCALE, FULL_DAY).format(first));
  }
  const last = fromIsoDate(dates[dates.length - 1]);
  const dayMonth = new Intl.DateTimeFormat(LOCALE, DAY_MONTH);
  return `${dayMonth.format(first)} – ${dayMonth.format(last)} ${last.getFullYear()}`;
}

export function describeMonth(date: Date): string {
  return capitalize(new Intl.DateTimeFormat(LOCALE, MONTH_YEAR).format(date));
}
