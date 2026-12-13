import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { adminGuard, authGuard, passwordChangeGuard } from './auth-guard';
import { Session } from './session';
import { aSession, aTemporaryPasswordSession } from './testing';

describe('route guards', () => {
  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  const url = (path: string) => TestBed.inject(Router).parseUrl(path);

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => sessionStorage.clear());

  it('sends a visitor to the login', () => {
    expect(run(authGuard)).toEqual(url('/login'));
  });

  it('lets a signed in employee through', () => {
    TestBed.inject(Session).start(aSession('receptionist'));

    expect(run(authGuard)).toBe(true);
  });

  it('lets a platform user through', () => {
    TestBed.inject(Session).start(aSession('platform'));

    expect(run(authGuard)).toBe(true);
  });

  it('sends a user with a temporary password to the password change', () => {
    TestBed.inject(Session).start(aTemporaryPasswordSession('admin'));

    expect(run(authGuard)).toEqual(url('/change-password'));
  });

  it('lets the user through once the password was changed', () => {
    const session = TestBed.inject(Session);
    session.start(aTemporaryPasswordSession('admin'));

    session.completePasswordChange();

    expect(run(authGuard)).toBe(true);
  });

  it('keeps a receptionist out of the administration pages', () => {
    TestBed.inject(Session).start(aSession('receptionist'));

    expect(run(adminGuard)).toEqual(url('/calendar'));
  });

  it('keeps a platform user out of the administration pages', () => {
    TestBed.inject(Session).start(aSession('platform'));

    expect(run(adminGuard)).toEqual(url('/calendar'));
  });

  it('lets an administrator into the administration pages', () => {
    TestBed.inject(Session).start(aSession('admin'));

    expect(run(adminGuard)).toBe(true);
  });

  describe('passwordChangeGuard', () => {
    it('sends a visitor to the login', () => {
      expect(run(passwordChangeGuard)).toEqual(url('/login'));
    });

    it('opens the password change for a user with a temporary password', () => {
      TestBed.inject(Session).start(aTemporaryPasswordSession('receptionist'));

      expect(run(passwordChangeGuard)).toBe(true);
    });

    it('sends a user with a permanent password to the calendar', () => {
      TestBed.inject(Session).start(aSession('admin'));

      expect(run(passwordChangeGuard)).toEqual(url('/calendar'));
    });
  });
});
