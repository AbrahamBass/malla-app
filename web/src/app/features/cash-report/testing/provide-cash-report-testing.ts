import { EnvironmentProviders, Provider } from '@angular/core';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { CashReportState } from '../application/cash-report-state';
import { INITIAL_MOVEMENTS } from '../application/sample-data';
import { CashMovement } from '../domain/cash-movement';

export const TEST_TODAY = new Date(2026, 9, 8, 10, 0);

export function provideCashReportTesting(
  movements: readonly CashMovement[] = [],
): (Provider | EnvironmentProviders)[] {
  return [
    ...provideUiTesting(),
    CashReportState,
    { provide: INITIAL_MOVEMENTS, useValue: movements },
  ];
}
