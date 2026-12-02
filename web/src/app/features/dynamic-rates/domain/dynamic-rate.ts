import { IsoDate } from '../../../shared/domain/iso-date';
import { Weekday } from '../../../shared/domain/weekday';
import { isSameSpan, RateSpan } from './rate-span';

export interface WeekdayTarget {
  readonly kind: 'weekday';
  readonly weekday: Weekday;
}

export interface DateTarget {
  readonly kind: 'date';
  readonly date: IsoDate;
}

export type RateTarget = WeekdayTarget | DateTarget;

export interface DynamicRate {
  readonly target: RateTarget;
  readonly span: RateSpan;
  readonly pricePerHour: number;
}

export interface DateRate extends DynamicRate {
  readonly target: DateTarget;
}

export function isDateRate(rate: DynamicRate): rate is DateRate {
  return rate.target.kind === 'date';
}

export function isSameTarget(a: RateTarget, b: RateTarget): boolean {
  if (a.kind === 'weekday') {
    return b.kind === 'weekday' && a.weekday === b.weekday;
  }
  return b.kind === 'date' && a.date === b.date;
}

export function isSameRate(a: DynamicRate, b: DynamicRate): boolean {
  return isSameTarget(a.target, b.target) && isSameSpan(a.span, b.span);
}
