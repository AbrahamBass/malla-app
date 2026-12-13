import { Route } from '@angular/router';
import { routes } from './app.routes';
import { authGuard, passwordChangeGuard } from './core/session/auth-guard';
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
        'availability',
        'dynamic-rates',
        'cash-report',
        'settings',
        'subscription',
      ]),
    );
  });

  it('opens the subscription to any signed in employee', () => {
    const subscription = (shell.children ?? []).find((route) => route.path === 'subscription');

    expect(subscription?.canActivate).toEqual([authGuard]);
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
