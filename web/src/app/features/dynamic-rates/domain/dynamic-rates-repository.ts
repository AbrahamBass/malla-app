import { DynamicRate, RateTarget } from './dynamic-rate';
import { RateSpan } from './rate-span';

export interface NewRateRequest {
  readonly targets: readonly RateTarget[];
  readonly span: RateSpan;
  readonly pricePerHour: number;
}

export abstract class DynamicRatesRepository {
  abstract list(): Promise<readonly DynamicRate[]>;
  abstract add(request: NewRateRequest): Promise<readonly DynamicRate[]>;
  abstract remove(rate: DynamicRate): Promise<readonly DynamicRate[]>;
}
