import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import { EnvironmentProviders, LOCALE_ID, Provider } from '@angular/core';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';

export function provideUiTesting(): (Provider | EnvironmentProviders)[] {
  registerLocaleData(es);
  return [
    { provide: LOCALE_ID, useValue: 'es' },
    provideNzNativeDateAdapter({ locale: 'es', firstDayOfWeek: 1 }),
    provideNzIconsTesting(),
  ];
}
