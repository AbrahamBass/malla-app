import { TestBed } from '@angular/core/testing';
import { Session, SESSION_KEY } from './session';
import { aSession, aTemporaryPasswordSession } from './testing';

describe('Session', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it('keeps the signed in user for the browser tab', () => {
    TestBed.inject(Session).start(aSession());

    TestBed.resetTestingModule();

    expect(TestBed.inject(Session).user()?.username).toBe('agomez');
  });

  it('forgets everything when it ends', () => {
    const session = TestBed.inject(Session);
    session.start(aSession());

    session.end();

    expect(session.token()).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('gives no token once expired', () => {
    const session = TestBed.inject(Session);

    session.start(aSession('admin', '2000-01-01T00:00:00Z'));

    expect(session.token()).toBeNull();
  });

  it('ignores unreadable stored data', () => {
    sessionStorage.setItem(SESSION_KEY, 'not-json');

    expect(TestBed.inject(Session).user()).toBeNull();
  });

  it.each([
    ['admin', false],
    ['receptionist', false],
    ['platform', true],
  ] as const)('tells whether a %s is the platform owner', (role, isPlatform) => {
    const session = TestBed.inject(Session);

    session.start(aSession(role));

    expect(session.isPlatform()).toBe(isPlatform);
  });

  it('is neither admin nor platform without a user', () => {
    const session = TestBed.inject(Session);

    expect(session.isAdmin()).toBe(false);
    expect(session.isPlatform()).toBe(false);
  });

  it('does not treat the platform owner as an administrator', () => {
    const session = TestBed.inject(Session);

    session.start(aSession('platform'));

    expect(session.isAdmin()).toBe(false);
  });

  it('knows when the password must be changed', () => {
    const session = TestBed.inject(Session);

    session.start(aTemporaryPasswordSession());

    expect(session.mustChangePassword()).toBe(true);
  });

  it('clears the temporary password and keeps it stored', () => {
    const session = TestBed.inject(Session);
    session.start(aTemporaryPasswordSession());

    session.completePasswordChange();

    expect(session.mustChangePassword()).toBe(false);
    TestBed.resetTestingModule();
    expect(TestBed.inject(Session).mustChangePassword()).toBe(false);
  });

  it('keeps the rest of the user when the password is changed', () => {
    const session = TestBed.inject(Session);
    session.start(aTemporaryPasswordSession('receptionist'));

    session.completePasswordChange();

    expect(session.user()).toMatchObject({ username: 'agomez', role: 'receptionist' });
  });

  it('requires a password change again when the API asks for it', () => {
    const session = TestBed.inject(Session);
    session.start(aSession());

    session.requirePasswordChange();

    expect(session.mustChangePassword()).toBe(true);
  });

  it('does nothing to complete a password change without a user', () => {
    const session = TestBed.inject(Session);

    session.completePasswordChange();

    expect(session.user()).toBeNull();
  });

  it('treats a session stored before the flag existed as permanent', () => {
    const user = { fullName: 'Ana', username: 'agomez', role: 'admin', businessName: 'Club' };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...aSession(), user }));

    expect(TestBed.inject(Session).mustChangePassword()).toBe(false);
  });
});
