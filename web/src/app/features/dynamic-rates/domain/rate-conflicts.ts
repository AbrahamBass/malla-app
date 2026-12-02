import { DynamicRate, isSameTarget, RateTarget } from './dynamic-rate';
import { RateSpan, spansOverlap } from './rate-span';

export function findConflicts(
  existing: readonly DynamicRate[],
  targets: readonly RateTarget[],
  span: RateSpan,
): DynamicRate[] {
  return existing.filter(
    (rate) =>
      targets.some((target) => isSameTarget(target, rate.target)) && spansOverlap(rate.span, span),
  );
}
