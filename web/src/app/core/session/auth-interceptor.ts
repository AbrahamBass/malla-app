import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SUBSCRIPTION_URL, SubscriptionNotice } from '../subscription-notice';
import { CHANGE_PASSWORD_URL, LOGIN_URL } from './auth-guard';
import { Session } from './session';

const API_PREFIX = '/api/';
const SIGN_IN_URL = '/api/auth/login';
const SUBSCRIPTION_API_PREFIX = '/api/subscription';
const SUBSCRIPTION_BLOCKED_CODE = 'SUBSCRIPTION_BLOCKED';
const PASSWORD_CHANGE_REQUIRED_CODE = 'PASSWORD_CHANGE_REQUIRED';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_PREFIX) || request.url === SIGN_IN_URL) {
    return next(request);
  }
  const session = inject(Session);
  const router = inject(Router);
  const injector = inject(Injector);
  const token = session.token();
  const authorized = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  const endSession = (): void => {
    session.end();
    void router.navigateByUrl(LOGIN_URL);
  };
  const requirePasswordChange = (): void => {
    session.requirePasswordChange();
    void router.navigateByUrl(CHANGE_PASSWORD_URL);
  };
  const showSubscription = (): void => {
    if (request.url.startsWith(SUBSCRIPTION_API_PREFIX)) {
      return;
    }
    void injector.get(SubscriptionNotice).refresh();
    if (!router.url.startsWith(SUBSCRIPTION_URL)) {
      void router.navigateByUrl(SUBSCRIPTION_URL);
    }
  };

  const react = (error: HttpErrorResponse): void => {
    if (error.status === HttpStatusCode.Unauthorized) {
      endSession();
    } else if (isRejection(error, HttpStatusCode.PaymentRequired, SUBSCRIPTION_BLOCKED_CODE)) {
      showSubscription();
    } else if (isRejection(error, HttpStatusCode.Forbidden, PASSWORD_CHANGE_REQUIRED_CODE)) {
      requirePasswordChange();
    }
  };

  return next(authorized).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        react(error);
      }
      return throwError(() => error);
    }),
  );
};

function isRejection(error: HttpErrorResponse, status: HttpStatusCode, code: string): boolean {
  return error.status === status && error.error?.code === code;
}
