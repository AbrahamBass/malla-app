import { InjectionToken } from '@angular/core';
import { AvailabilityException } from '../domain/availability-exception';

export const INITIAL_EXCEPTIONS = new InjectionToken<readonly AvailabilityException[]>(
  'INITIAL_EXCEPTIONS',
  { factory: () => [] },
);
