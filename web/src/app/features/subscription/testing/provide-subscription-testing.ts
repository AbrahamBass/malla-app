import { EnvironmentProviders, Provider } from '@angular/core';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { FakeSubscriptionRepository } from './fake-subscription-repository';

export function provideSubscriptionTesting(
  repository = new FakeSubscriptionRepository(),
): (Provider | EnvironmentProviders)[] {
  return [...provideUiTesting(), { provide: SubscriptionRepository, useValue: repository }];
}
