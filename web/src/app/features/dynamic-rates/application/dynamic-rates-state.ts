import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { addRates } from '../domain/add-rates';
import { DynamicRate } from '../domain/dynamic-rate';
import { DynamicRatesRepository, NewRateRequest } from '../domain/dynamic-rates-repository';
import { removeRate } from '../domain/remove-rate';
import { INITIAL_DYNAMIC_RATES } from './initial-rates';

@Injectable()
export class DynamicRatesState {
  private readonly repository = inject(DynamicRatesRepository);
  private readonly ratesState = signal<readonly DynamicRate[]>(inject(INITIAL_DYNAMIC_RATES));
  private readonly failureCode = signal<string | null>(null);

  readonly rates = this.ratesState.asReadonly();
  readonly failure = this.failureCode.asReadonly();

  async load(): Promise<void> {
    try {
      this.ratesState.set(await this.repository.list());
    } catch (error) {
      this.fail(error);
    }
  }

  add(request: NewRateRequest): void {
    const { targets, span, pricePerHour } = request;
    this.ratesState.update((rates) => addRates(rates, targets, span, pricePerHour));
    void this.confirm(() => this.repository.add(request));
  }

  remove(rate: DynamicRate): void {
    this.ratesState.update((rates) => removeRate(rates, rate));
    void this.confirm(() => this.repository.remove(rate));
  }

  private async confirm(change: () => Promise<readonly DynamicRate[]>): Promise<void> {
    this.failureCode.set(null);
    try {
      this.ratesState.set(await change());
    } catch (error) {
      await this.load();
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
  }
}
