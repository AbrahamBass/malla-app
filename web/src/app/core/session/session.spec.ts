import { TestBed } from '@angular/core/testing';
import { Session, SESSION_KEY } from './session';
import { aSession } from './testing';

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
});
