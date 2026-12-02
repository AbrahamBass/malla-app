import { DynamicRate } from '../domain/dynamic-rate';
import { FULL_DAY } from '../domain/rate-span';

export function aRate(changes: Partial<DynamicRate> = {}): DynamicRate {
  return {
    target: { kind: 'weekday', weekday: 'monday' },
    span: FULL_DAY,
    pricePerHour: 80000,
    ...changes,
  };
}
