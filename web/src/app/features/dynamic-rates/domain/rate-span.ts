import {
  isValidRange,
  MINUTES_PER_DAY,
  TimeOfDay,
  timeToMinutes,
} from '../../../shared/domain/time-of-day';

export interface FullDaySpan {
  readonly kind: 'full_day';
}

export interface TimeRangeSpan {
  readonly kind: 'time_range';
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
}

export type RateSpan = FullDaySpan | TimeRangeSpan;

export const FULL_DAY: FullDaySpan = { kind: 'full_day' };

export function isValidSpan(span: RateSpan): boolean {
  return span.kind === 'full_day' || isValidRange(span.from, span.to);
}

export function spanStart(span: RateSpan): number {
  return span.kind === 'full_day' ? 0 : timeToMinutes(span.from);
}

export function spanEnd(span: RateSpan): number {
  return span.kind === 'full_day' ? MINUTES_PER_DAY : timeToMinutes(span.to);
}

export function spansOverlap(a: RateSpan, b: RateSpan): boolean {
  return spanStart(a) < spanEnd(b) && spanStart(b) < spanEnd(a);
}

export function isSameSpan(a: RateSpan, b: RateSpan): boolean {
  return spanStart(a) === spanStart(b) && spanEnd(a) === spanEnd(b);
}
