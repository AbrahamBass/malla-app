import { Routes } from '@angular/router';
import { DynamicRatesState } from '../application/dynamic-rates-state';
import { DynamicRatesRepository } from '../domain/dynamic-rates-repository';
import { DynamicRatesHttpRepository } from '../infrastructure/dynamic-rates-http-repository';
import { DynamicRatesPage } from './dynamic-rates-page/dynamic-rates-page';

export const dynamicRatesRoutes: Routes = [
  {
    path: '',
    component: DynamicRatesPage,
    providers: [
      DynamicRatesState,
      { provide: DynamicRatesRepository, useClass: DynamicRatesHttpRepository },
    ],
  },
];
