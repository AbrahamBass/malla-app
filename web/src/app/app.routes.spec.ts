import { Route } from '@angular/router';
import { routes } from './app.routes';
import {
  adminGuard,
  authGuard,
  businessGuard,
  passwordChangeGuard,
  platformGuard,
} from './core/session/auth-guard';
import { Shell } from './layout/shell/shell';

const isShell = (route: Route): boolean => route.path === '' && route.children !== undefined;

describe('routes', () => {
  const shell: Route = routes.find(isShell)!;
  const shellPaths = (): (string | undefined)[] =>
    (shell.children ?? []).map((route) => route.path);

  it('wraps the application pages in the shell loaded on demand', async () => {
    await expect(shell.loadComponent?.()).resolves.toBe(Shell);
  });

  it('has a login page outside the shell', () => {
    const login = routes.find((route) => route.path === 'login');

    expect(login).toBeDefined();
    expect(login?.component).toBeUndefined();
    expect(shellPaths()).not.toContain('login');
  });

  it('keeps every application page inside the shell', () => {
    expect(shellPaths()).toEqual(
      expect.arrayContaining([
        'calendar',
        'classes',
        'availability',
        'dynamic-rates',
        'cash-report',
        'settings',
        'subscription',
        'platform',
      ]),
    );
  });

  it('opens the classes to administrators and receptionists after the business check', () => {
    const classes = (shell.children ?? []).find((route) => route.path === 'classes');

    expect(classes?.canActivate).toEqual([businessGuard]);
  });

  it('loads the classes page on demand', async () => {
    const classes = (shell.children ?? []).find((route) => route.path === 'classes');

    expect(classes?.component).toBeUndefined();
    expect(classes?.loadChildren).toBeDefined();
  });

  it('opens the subscription to any signed in employee', () => {
    const subscription = (shell.children ?? []).find((route) => route.path === 'subscription');

    expect(subscription?.canActivate).toEqual([authGuard, businessGuard]);
  });

  it.each([
    'calendar',
    'classes',
    'availability',
    'dynamic-rates',
    'cash-report',
    'settings',
    'subscription',
  ])('keeps the platform owner out of %s', (path) => {
    const route = (shell.children ?? []).find((child) => child.path === path);

    expect(route?.canActivate).toContain(businessGuard);
  });

  it.each(['availability', 'dynamic-rates', 'settings'])(
    'keeps %s for administrators after the business check',
    (path) => {
      const route = (shell.children ?? []).find((child) => child.path === path);

      expect(route?.canActivate).toEqual([businessGuard, adminGuard]);
    },
  );

  it('opens the platform section only to the platform owner', () => {
    const platform = (shell.children ?? []).find((route) => route.path === 'platform');

    expect(platform?.canActivate).toEqual([platformGuard]);
  });

  it('has a password change page outside the shell', () => {
    const change = routes.find((route) => route.path === 'change-password');

    expect(change?.canActivate).toEqual([passwordChangeGuard]);
    expect(shellPaths()).not.toContain('change-password');
  });

  it('opens the calendar by default', () => {
    const home = (shell.children ?? []).find((route) => route.path === '');

    expect(home).toMatchObject({ pathMatch: 'full', redirectTo: 'calendar' });
  });
});
