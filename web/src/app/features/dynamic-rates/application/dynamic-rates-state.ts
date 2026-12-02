import { inject, Injectable, signal } from '@angular/core';
import { addRates } from '../domain/add-rates';
import { DynamicRate, RateTarget } from '../domain/dynamic-rate';
import { RateSpan } from '../domain/rate-span';
import { removeRate } from '../domain/remove-rate';
import { INITIAL_DYNAMIC_RATES } from './initial-rates';

export interface NewRateRequest {
  readonly targets: readonly RateTarget[];
  readonly span: RateSpan;
  readonly pricePerHour: number;
}

@Injectable()
export class DynamicRatesState {
  private readonly ratesState = signal<readonly DynamicRate[]>(inject(INITIAL_DYNAMIC_RATES));

  readonly rates = this.ratesState.asReadonly();

  add({ targets, span, pricePerHour }: NewRateRequest): void {
    this.ratesState.update((rates) => addRates(rates, targets, span, pricePerHour));
  }

  remove(rate: DynamicRate): void {
    this.ratesState.update((rates) => removeRate(rates, rate));
  }
}
