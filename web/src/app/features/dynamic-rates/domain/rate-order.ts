import { WEEKDAYS } from '../../../shared/domain/weekday';
import { DynamicRate, RateTarget } from './dynamic-rate';
import { spanStart } from './rate-span';

const WEEKDAY_GROUP = '0';
const DATE_GROUP = '1';

function targetOrder(target: RateTarget): string {
  if (target.kind === 'weekday') {
    return `${WEEKDAY_GROUP}-${WEEKDAYS.indexOf(target.weekday)}`;
  }
  return `${DATE_GROUP}-${target.date}`;
}

export function compareRates(a: DynamicRate, b: DynamicRate): number {
  return (
    targetOrder(a.target).localeCompare(targetOrder(b.target)) ||
    spanStart(a.span) - spanStart(b.span)
  );
}
