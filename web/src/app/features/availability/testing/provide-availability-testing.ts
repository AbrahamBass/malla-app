import { EnvironmentProviders, Provider } from '@angular/core';
import { isoDateInDays } from '../../../shared/domain/iso-date';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { provideConfirmDialogTesting } from '../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { ExceptionsState } from '../application/exceptions-state';
import { INITIAL_EXCEPTIONS } from '../application/initial-exceptions';
import { AvailabilityException } from '../domain/availability-exception';
import { AvailabilityRepository } from '../domain/availability-repository';
import { FakeAvailabilityRepository } from './fake-availability-repository';

function sampleExceptions(): readonly AvailabilityException[] {
  return [
    { kind: 'full_day', date: isoDateInDays(3) },
    { kind: 'time_range', date: isoDateInDays(7), from: '14:00', to: '16:00' },
  ];
}

export function provideAvailabilityTesting(): (Provider | EnvironmentProviders)[] {
  const exceptions = sampleExceptions();
  return [
    ...provideUiTesting(),
    ...provideConfirmDialogTesting(),
    ExceptionsState,
    { provide: INITIAL_EXCEPTIONS, useValue: exceptions },
    { provide: AvailabilityRepository, useValue: new FakeAvailabilityRepository(exceptions) },
  ];
}
