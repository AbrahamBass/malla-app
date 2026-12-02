import { InjectionToken } from '@angular/core';
import { DynamicRate } from '../domain/dynamic-rate';

export const INITIAL_DYNAMIC_RATES = new InjectionToken<readonly DynamicRate[]>(
  'INITIAL_DYNAMIC_RATES',
  { factory: () => [] },
);
