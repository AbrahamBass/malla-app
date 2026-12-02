import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { adminGuard, authGuard } from './auth-guard';
import { Session } from './session';
import { aSession } from './testing';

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

  it('keeps a receptionist out of the administration pages', () => {
    TestBed.inject(Session).start(aSession('receptionist'));

    expect(run(adminGuard)).toEqual(url('/calendar'));
  });

  it('lets an administrator into the administration pages', () => {
    TestBed.inject(Session).start(aSession('admin'));

    expect(run(adminGuard)).toBe(true);
  });
});
