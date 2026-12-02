import { EnvironmentProviders, Provider } from '@angular/core';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { DynamicRatesState } from '../application/dynamic-rates-state';
import { INITIAL_DYNAMIC_RATES } from '../application/initial-rates';
import { DynamicRate } from '../domain/dynamic-rate';
import { DynamicRatesRepository } from '../domain/dynamic-rates-repository';
import { FakeDynamicRatesRepository } from './fake-dynamic-rates-repository';

export function provideDynamicRatesTesting(
  rates: readonly DynamicRate[] = [],
): (Provider | EnvironmentProviders)[] {
  return [
    ...provideUiTesting(),
    DynamicRatesState,
    { provide: INITIAL_DYNAMIC_RATES, useValue: rates },
    { provide: DynamicRatesRepository, useValue: new FakeDynamicRatesRepository(rates) },
  ];
}
