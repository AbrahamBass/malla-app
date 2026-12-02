import { InjectionToken } from '@angular/core';
import { CashMovement } from '../domain/cash-movement';

export const INITIAL_MOVEMENTS = new InjectionToken<readonly CashMovement[]>('INITIAL_MOVEMENTS', {
  factory: () => [],
});
