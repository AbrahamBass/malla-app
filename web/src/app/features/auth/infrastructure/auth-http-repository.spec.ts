import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthHttpRepository } from './auth-http-repository';

describe('AuthHttpRepository', () => {
  const credentials = { username: 'agomez', password: 'secret-password' };
  let repository: AuthHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(AuthHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('maps the response to a session', async () => {
    const session = repository.signIn(credentials);

    server.expectOne('/api/auth/login').flush({
      accessToken: 'token',
      expiresAt: '2999-01-01T00:00:00Z',
      user: { fullName: 'Ana', username: 'agomez', role: 'Receptionist', businessName: 'Club' },
    });

    expect((await session).user.role).toBe('receptionist');
  });

  it.each([
    [401, 'invalid_credentials'],
    [429, 'too_many_attempts'],
    [500, 'unavailable'],
  ])('reports status %i as %s', async (status, reason) => {
    const session = repository.signIn(credentials);

    server.expectOne('/api/auth/login').flush(null, { status, statusText: 'Error' });

    await expect(session).rejects.toMatchObject({ reason });
  });
});
