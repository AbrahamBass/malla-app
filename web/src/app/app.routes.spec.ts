import { Route } from '@angular/router';
import { routes } from './app.routes';
import { Shell } from './layout/shell/shell';

describe('routes', () => {
  const shell: Route = routes.find((route) => route.component === Shell)!;
  const shellPaths = (): (string | undefined)[] =>
    (shell.children ?? []).map((route) => route.path);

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
      ]),
    );
  });

  it('opens the calendar by default', () => {
    const home = (shell.children ?? []).find((route) => route.path === '');

    expect(home).toMatchObject({ pathMatch: 'full', redirectTo: 'calendar' });
  });
});
