import { addDaysToIso, IsoDate, startOfWeekIso } from '../../../shared/domain/iso-date';

export interface BookingWindow {
  readonly from: IsoDate;
  readonly to: IsoDate;
}

const WINDOW_DAYS = 42;
const YEAR_AND_MONTH = 7;

export function bookingWindow(date: IsoDate): BookingWindow {
  const from = startOfWeekIso(`${date.slice(0, YEAR_AND_MONTH)}-01` as IsoDate);
  return { from, to: addDaysToIso(from, WINDOW_DAYS - 1) };
}

export function isInWindow(date: IsoDate, window: BookingWindow): boolean {
  return date >= window.from && date <= window.to;
}
