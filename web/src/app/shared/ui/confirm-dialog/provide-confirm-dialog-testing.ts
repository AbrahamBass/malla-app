import { ANIMATION_MODULE_TYPE, EnvironmentProviders, Provider } from '@angular/core';

export function provideConfirmDialogTesting(): (Provider | EnvironmentProviders)[] {
  return [{ provide: ANIMATION_MODULE_TYPE, useValue: 'NoopAnimations' }];
}
