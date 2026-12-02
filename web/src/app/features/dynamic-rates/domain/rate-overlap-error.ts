import { DynamicRate } from './dynamic-rate';

export class RateOverlapError extends Error {
  constructor(readonly conflicts: readonly DynamicRate[]) {
    super('The rate overlaps existing rates');
    this.name = 'RateOverlapError';
  }
}
