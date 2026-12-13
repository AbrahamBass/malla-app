import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

export const LOGIN_URL = '/login';
export const CHANGE_PASSWORD_URL = '/change-password';
export const CALENDAR_URL = '/calendar';
export const PLATFORM_URL = '/platform';

export const authGuard: CanActivateFn = () => {
  const session = inject(Session);
  const router = inject(Router);
  if (session.token() === null) {
    return router.parseUrl(LOGIN_URL);
  }
  return session.mustChangePassword() ? router.parseUrl(CHANGE_PASSWORD_URL) : true;
};

export const passwordChangeGuard: CanActivateFn = () => {
  const session = inject(Session);
  const router = inject(Router);
  if (session.token() === null) {
    return router.parseUrl(LOGIN_URL);
  }
  return session.mustChangePassword() || router.parseUrl(CALENDAR_URL);
};

export const businessGuard: CanActivateFn = () =>
  !inject(Session).isPlatform() || inject(Router).parseUrl(PLATFORM_URL);

export const platformGuard: CanActivateFn = () =>
  inject(Session).isPlatform() || inject(Router).parseUrl(CALENDAR_URL);

export const adminGuard: CanActivateFn = () =>
  inject(Session).isAdmin() || inject(Router).parseUrl(CALENDAR_URL);
