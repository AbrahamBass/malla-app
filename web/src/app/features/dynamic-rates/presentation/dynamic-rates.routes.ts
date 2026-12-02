import { Routes } from '@angular/router';
import { DynamicRatesState } from '../application/dynamic-rates-state';
import { DynamicRatesPage } from './dynamic-rates-page/dynamic-rates-page';

export const dynamicRatesRoutes: Routes = [
  { path: '', component: DynamicRatesPage, providers: [DynamicRatesState] },
];
