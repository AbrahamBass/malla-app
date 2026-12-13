import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthHttpRepository } from './auth-http-repository';

describe('AuthHttpRepository', () => {
  const credentials = { username: 'agomez', password: 'secret-password' };
  let repository: AuthHttpRepository;
  let server: HttpTestingController;

  const loginResponse = (role: string, mustChangePassword = false) => ({
    accessToken: 'token',
    expiresAt: '2999-01-01T00:00:00Z',
    user: { fullName: 'Ana', username: 'agomez', role, businessName: 'Club', mustChangePassword },
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(AuthHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it.each([
    ['Admin', 'admin'],
    ['Receptionist', 'receptionist'],
    ['Platform', 'platform'],
  ])('maps the %s role to %s', async (role, expected) => {
    const session = repository.signIn(credentials);

    server.expectOne('/api/auth/login').flush(loginResponse(role));

    expect((await session).user.role).toBe(expected);
  });

  it('keeps the temporary password flag', async () => {
    const session = repository.signIn(credentials);

    server.expectOne('/api/auth/login').flush(loginResponse('Admin', true));

    expect((await session).user.mustChangePassword).toBe(true);
  });

  it('maps the token and its expiry', async () => {
    const session = repository.signIn(credentials);

    server.expectOne('/api/auth/login').flush(loginResponse('Admin'));

    expect(await session).toMatchObject({ token: 'token', expiresAt: '2999-01-01T00:00:00Z' });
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

  describe('changePassword', () => {
    const change = { currentPassword: 'temporal-1', newPassword: 'definitiva-2' };

    it('posts both passwords', async () => {
      const result = repository.changePassword(change);

      const pending = server.expectOne('/api/auth/password');
      pending.flush(null, { status: 204, statusText: 'No Content' });

      await result;
      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toEqual(change);
    });

    it('reports a wrong current password', async () => {
      const result = repository.changePassword(change);

      server
        .expectOne('/api/auth/password')
        .flush({ code: 'INVALID_CREDENTIALS' }, { status: 400, statusText: 'Bad Request' });

      await expect(result).rejects.toMatchObject({ reason: 'wrong_current_password' });
    });

    it('reports any other bad request as unavailable', async () => {
      const result = repository.changePassword(change);

      server
        .expectOne('/api/auth/password')
        .flush({ code: 'OTHER' }, { status: 400, statusText: 'Bad Request' });

      await expect(result).rejects.toMatchObject({ reason: 'unavailable' });
    });

    it('reports a server failure as unavailable', async () => {
      const result = repository.changePassword(change);

      server.expectOne('/api/auth/password').flush(null, { status: 500, statusText: 'Error' });

      await expect(result).rejects.toMatchObject({ reason: 'unavailable' });
    });
  });
});
