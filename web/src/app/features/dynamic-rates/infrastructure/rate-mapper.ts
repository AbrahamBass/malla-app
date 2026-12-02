import { DynamicRate, RateTarget } from '../domain/dynamic-rate';
import { NewRateRequest } from '../domain/dynamic-rates-repository';
import { compareRates } from '../domain/rate-order';
import { FULL_DAY, RateSpan } from '../domain/rate-span';
import { RateDto } from './rate-dto';

function toTarget({ weekday, date }: RateDto): RateTarget {
  if (weekday) {
    return { kind: 'weekday', weekday };
  }
  if (date) {
    return { kind: 'date', date };
  }
  throw new Error('A rate needs a weekday or a date.');
}

function toSpan({ from, to }: RateDto): RateSpan {
  return from && to ? { kind: 'time_range', from, to } : FULL_DAY;
}

export function toRates(dtos: readonly RateDto[]): DynamicRate[] {
  return dtos
    .map((dto) => ({ target: toTarget(dto), span: toSpan(dto), pricePerHour: dto.pricePerHour }))
    .sort(compareRates);
}

export function toRangeDto(span: RateSpan): { readonly from?: string; readonly to?: string } {
  return span.kind === 'time_range' ? { from: span.from, to: span.to } : {};
}

export function toTargetDto(target: RateTarget): Readonly<Record<string, string>> {
  return target.kind === 'weekday' ? { weekday: target.weekday } : { date: target.date };
}

export function toNewRatesDto({ targets, span, pricePerHour }: NewRateRequest) {
  const weekdays = targets.flatMap((target) => (target.kind === 'weekday' ? [target.weekday] : []));
  const date = targets.flatMap((target) => (target.kind === 'date' ? [target.date] : []))[0];
  return { ...(date ? { date } : { weekdays }), ...toRangeDto(span), pricePerHour };
}
