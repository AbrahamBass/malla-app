import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

export const authGuard: CanActivateFn = () =>
  inject(Session).token() !== null || inject(Router).parseUrl('/login');

export const adminGuard: CanActivateFn = () =>
  inject(Session).isAdmin() || inject(Router).parseUrl('/calendar');
