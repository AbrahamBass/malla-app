import { DynamicRate, RateTarget } from './dynamic-rate';
import { findConflicts } from './rate-conflicts';
import { compareRates } from './rate-order';
import { RateOverlapError } from './rate-overlap-error';
import { RateSpan } from './rate-span';

export function addRates(
  existing: readonly DynamicRate[],
  targets: readonly RateTarget[],
  span: RateSpan,
  pricePerHour: number,
): DynamicRate[] {
  const conflicts = findConflicts(existing, targets, span);
  if (conflicts.length > 0) {
    throw new RateOverlapError(conflicts);
  }
  const created = targets.map((target): DynamicRate => ({ target, span, pricePerHour }));
  return [...existing, ...created].sort(compareRates);
}
