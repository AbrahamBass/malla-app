import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/session/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/presentation/auth.routes').then((module) => module.authRoutes),
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then((module) => module.Shell),
    canActivate: [authGuard],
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
        canActivate: [adminGuard],
        loadChildren: () =>
          import('./features/availability/presentation/availability.routes').then(
            (module) => module.availabilityRoutes,
          ),
      },
      {
        path: 'dynamic-rates',
        canActivate: [adminGuard],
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
        canActivate: [adminGuard],
        loadChildren: () =>
          import('./features/settings/presentation/settings.routes').then(
            (module) => module.settingsRoutes,
          ),
      },
    ],
  },
];
