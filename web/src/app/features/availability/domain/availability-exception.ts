import { IsoDate } from '../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../shared/domain/time-of-day';

export interface FullDayException {
  readonly kind: 'full_day';
  readonly date: IsoDate;
}

export interface TimeRangeException {
  readonly kind: 'time_range';
  readonly date: IsoDate;
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
}

export type AvailabilityException = FullDayException | TimeRangeException;

export type ExceptionRule =
  | { readonly kind: 'full_day' }
  | { readonly kind: 'time_range'; readonly from: TimeOfDay; readonly to: TimeOfDay };

export function isSameException(a: AvailabilityException, b: AvailabilityException): boolean {
  if (a.date !== b.date || a.kind !== b.kind) {
    return false;
  }
  if (a.kind === 'full_day' || b.kind === 'full_day') {
    return true;
  }
  return a.from === b.from && a.to === b.to;
}
