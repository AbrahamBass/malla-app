import { addRates } from '../domain/add-rates';
import { DynamicRate } from '../domain/dynamic-rate';
import { DynamicRatesRepository, NewRateRequest } from '../domain/dynamic-rates-repository';
import { removeRate } from '../domain/remove-rate';

export class FakeDynamicRatesRepository extends DynamicRatesRepository {
  constructor(private rates: readonly DynamicRate[] = []) {
    super();
  }

  async list(): Promise<readonly DynamicRate[]> {
    return this.rates;
  }

  async add({ targets, span, pricePerHour }: NewRateRequest): Promise<readonly DynamicRate[]> {
    this.rates = addRates(this.rates, targets, span, pricePerHour);
    return this.rates;
  }

  async remove(rate: DynamicRate): Promise<readonly DynamicRate[]> {
    this.rates = removeRate(this.rates, rate);
    return this.rates;
  }
}
