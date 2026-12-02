import { EnvironmentProviders, Provider } from '@angular/core';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { DynamicRatesState } from '../application/dynamic-rates-state';
import { INITIAL_DYNAMIC_RATES } from '../application/initial-rates';
import { DynamicRate } from '../domain/dynamic-rate';

export function provideDynamicRatesTesting(
  rates: readonly DynamicRate[] = [],
): (Provider | EnvironmentProviders)[] {
  return [
    ...provideUiTesting(),
    DynamicRatesState,
    { provide: INITIAL_DYNAMIC_RATES, useValue: rates },
  ];
}
