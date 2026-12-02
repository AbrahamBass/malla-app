import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/presentation/auth.routes').then((module) => module.authRoutes),
  },
  {
    path: '',
    component: Shell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'calendar' },
      {
        path: 'calendar',
        loadChildren: () =>
          import('./features/bookings/presentation/bookings.routes').then(
            (module) => module.bookingsRoutes,
          ),
      },
      {
        path: 'availability',
        loadChildren: () =>
          import('./features/availability/presentation/availability.routes').then(
            (module) => module.availabilityRoutes,
          ),
      },
      {
        path: 'dynamic-rates',
        loadChildren: () =>
          import('./features/dynamic-rates/presentation/dynamic-rates.routes').then(
            (module) => module.dynamicRatesRoutes,
          ),
      },
      {
        path: 'cash-report',
        loadChildren: () =>
          import('./features/cash-report/presentation/cash-report.routes').then(
            (module) => module.cashReportRoutes,
          ),
      },
      {
        path: 'settings',
        loadChildren: () =>
          import('./features/settings/presentation/settings.routes').then(
            (module) => module.settingsRoutes,
          ),
      },
    ],
  },
];
