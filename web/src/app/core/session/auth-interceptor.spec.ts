import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { SubscriptionNotice } from '../subscription-notice';
import { FakeSubscriptionNotice } from '../testing/fake-subscription-notice';
import { authInterceptor } from './auth-interceptor';
import { Session } from './session';
import { aSession } from './testing';

@Component({ template: '' })
class BlankPage {}

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let session: Session;
  let notice: FakeSubscriptionNotice;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'subscription', component: BlankPage }]),
        { provide: SubscriptionNotice, useClass: FakeSubscriptionNotice },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    session = TestBed.inject(Session);
    notice = TestBed.inject(SubscriptionNotice) as FakeSubscriptionNotice;
    session.start(aSession());
  });

  afterEach(() => sessionStorage.clear());

  it('sends the token to the API', () => {
    http.get('/api/courts').subscribe();

    const request = server.expectOne('/api/courts').request;

    expect(request.headers.get('Authorization')).toBe('Bearer test-token');
  });

  it('never sends the token to other addresses', () => {
    http.get('https://example.com/data').subscribe();

    const request = server.expectOne('https://example.com/data').request;

    expect(request.headers.has('Authorization')).toBe(false);
  });

  it('ends the session and opens the login when the API rejects the token', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    http.get('/api/courts').subscribe({ error: () => undefined });

    server.expectOne('/api/courts').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(session.user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  describe('when the subscription blocks the business', () => {
    const blocked = { code: 'SUBSCRIPTION_BLOCKED' };
    const paymentRequired = { status: 402, statusText: 'Payment Required' };

    it('refreshes the subscription and opens the subscription page', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush(blocked, paymentRequired);

      expect(notice.refreshCalls).toBe(1);
      expect(navigate).toHaveBeenCalledWith('/subscription');
    });

    it('keeps the session open', () => {
      vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush(blocked, paymentRequired);

      expect(session.user()).not.toBeNull();
    });

    it('still reports the error to the caller', () => {
      vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      const failure = vi.fn();
      http.get('/api/courts').subscribe({ error: failure });

      server.expectOne('/api/courts').flush(blocked, paymentRequired);

      expect(failure).toHaveBeenCalledOnce();
    });

    it('does not navigate again when already on the subscription page', async () => {
      await TestBed.inject(Router).navigateByUrl('/subscription');
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush(blocked, paymentRequired);

      expect(navigate).not.toHaveBeenCalled();
      expect(notice.refreshCalls).toBe(1);
    });

    it('ignores a payment required answer with another code', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush({ code: 'OTHER' }, paymentRequired);

      expect(notice.refreshCalls).toBe(0);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('ignores a payment required answer from the subscription API itself', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.post('/api/subscription/charge', null).subscribe({ error: () => undefined });

      server.expectOne('/api/subscription/charge').flush(blocked, paymentRequired);

      expect(notice.refreshCalls).toBe(0);
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('when the password must be changed', () => {
    const forbidden = { status: 403, statusText: 'Forbidden' };

    it('opens the password change page', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush({ code: 'PASSWORD_CHANGE_REQUIRED' }, forbidden);

      expect(navigate).toHaveBeenCalledWith('/change-password');
    });

    it('remembers that the password change is pending', () => {
      vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush({ code: 'PASSWORD_CHANGE_REQUIRED' }, forbidden);

      expect(session.mustChangePassword()).toBe(true);
    });

    it('ignores a forbidden answer with another code', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      http.get('/api/courts').subscribe({ error: () => undefined });

      server.expectOne('/api/courts').flush({ code: 'FORBIDDEN' }, forbidden);

      expect(navigate).not.toHaveBeenCalled();
      expect(session.mustChangePassword()).toBe(false);
    });
  });

  it('keeps the session when the API fails for another reason', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    http.get('/api/courts').subscribe({ error: () => undefined });

    server.expectOne('/api/courts').flush(null, { status: 500, statusText: 'Error' });

    expect(session.user()).not.toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });
});
