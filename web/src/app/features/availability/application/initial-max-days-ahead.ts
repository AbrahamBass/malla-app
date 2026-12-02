import { InjectionToken } from '@angular/core';

const DEFAULT_MAX_DAYS_AHEAD = 5;

export const INITIAL_MAX_DAYS_AHEAD = new InjectionToken<number>('INITIAL_MAX_DAYS_AHEAD', {
  factory: () => DEFAULT_MAX_DAYS_AHEAD,
});
