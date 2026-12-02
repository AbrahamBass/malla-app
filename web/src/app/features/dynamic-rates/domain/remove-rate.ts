import { DynamicRate, isSameRate } from './dynamic-rate';

export function removeRate(list: readonly DynamicRate[], target: DynamicRate): DynamicRate[] {
  return list.filter((rate) => !isSameRate(rate, target));
}
