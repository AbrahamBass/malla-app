import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth-interceptor';
import { Session } from './session';
import { aSession } from './testing';

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let session: Session;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    session = TestBed.inject(Session);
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
});
