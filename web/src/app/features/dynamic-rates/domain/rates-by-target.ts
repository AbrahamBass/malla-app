import { Weekday } from '../../../shared/domain/weekday';
import { DateRate, DynamicRate, isDateRate } from './dynamic-rate';
import { compareRates } from './rate-order';

export function ratesOfWeekday(list: readonly DynamicRate[], weekday: Weekday): DynamicRate[] {
  return list
    .filter((rate) => rate.target.kind === 'weekday' && rate.target.weekday === weekday)
    .sort(compareRates);
}

export function dateRates(list: readonly DynamicRate[]): DateRate[] {
  return list.filter(isDateRate).sort(compareRates);
}
