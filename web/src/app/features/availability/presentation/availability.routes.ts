import { Routes } from '@angular/router';
import { ExceptionsState } from '../application/exceptions-state';
import { AvailabilityPage } from './availability-page/availability-page';

export const availabilityRoutes: Routes = [
  { path: '', component: AvailabilityPage, providers: [ExceptionsState] },
];
