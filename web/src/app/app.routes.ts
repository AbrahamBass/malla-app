import { Routes } from '@angular/router';
import {
  adminGuard,
  authGuard,
  businessGuard,
  passwordChangeGuard,
  platformGuard,
} from './core/session/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./features/auth/presentation/auth.routes').then((module) => module.authRoutes),
  },
  {
    path: 'change-password',
    canActivate: [passwordChangeGuard],
    loadChildren: () =>
      import('./features/auth/presentation/auth.routes').then(
        (module) => module.changePasswordRoutes,
      ),
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then((module) => module.Shell),
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'calendar' },
      {
        path: 'calendar',
        canActivate: [businessGuard],
        loadChildren: () =>
          import('./features/bookings/presentation/bookings.routes').then(
            (module) => module.bookingsRoutes,
          ),
      },
      {
        path: 'classes',
        canActivate: [businessGuard],
        loadChildren: () =>
          import('./features/classes/presentation/classes.routes').then(
            (module) => module.classesRoutes,
          ),
      },
      {
        path: 'availability',
        canActivate: [businessGuard, adminGuard],
        loadChildren: () =>
          import('./features/availability/presentation/availability.routes').then(
            (module) => module.availabilityRoutes,
          ),
      },
      {
        path: 'dynamic-rates',
        canActivate: [businessGuard, adminGuard],
        loadChildren: () =>
          import('./features/dynamic-rates/presentation/dynamic-rates.routes').then(
            (module) => module.dynamicRatesRoutes,
          ),
      },
      {
        path: 'cash-report',
        canActivate: [businessGuard],
        loadChildren: () =>
          import('./features/cash-report/presentation/cash-report.routes').then(
            (module) => module.cashReportRoutes,
          ),
      },
      {
        path: 'platform',
        canActivate: [platformGuard],
        loadChildren: () =>
          import('./features/platform/presentation/platform.routes').then(
            (module) => module.platformRoutes,
          ),
      },
      {
        path: 'subscription',
        canActivate: [authGuard, businessGuard],
        loadChildren: () =>
          import('./features/subscription/presentation/subscription.routes').then(
            (module) => module.subscriptionRoutes,
          ),
      },
      {
        path: 'settings',
        canActivate: [businessGuard, adminGuard],
        loadChildren: () =>
          import('./features/settings/presentation/settings.routes').then(
            (module) => module.settingsRoutes,
          ),
      },
    ],
  },
];
