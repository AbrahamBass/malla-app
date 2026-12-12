import { fromIsoDate } from '../../../shared/domain/iso-date';
import { formatPrice } from '../../../shared/ui/format-price';
import { WEEKDAY_LABELS } from '../../../shared/ui/weekday-labels';
import { DynamicRate, RateTarget } from '../domain/dynamic-rate';
import { RateSpan } from '../domain/rate-span';

const DATE_LOCALE = 'es';
const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

export function describeSpan(span: RateSpan): string {
  return span.kind === 'full_day' ? 'Todo el día' : `${span.from} – ${span.to}`;
}

export function describeRate(rate: DynamicRate): string {
  return `${describeTarget(rate.target)} ${describeSpan(rate.span)}`;
}

function describeTarget(target: RateTarget): string {
  if (target.kind === 'weekday') {
    return WEEKDAY_LABELS[target.weekday];
  }
  return new Intl.DateTimeFormat(DATE_LOCALE, DATE_FORMAT).format(fromIsoDate(target.date));
}

export function describeConflict(rate: DynamicRate): string {
  return `${describeTarget(rate.target)} ${describeSpan(rate.span)} (${formatPrice(rate.pricePerHour)})`;
}
