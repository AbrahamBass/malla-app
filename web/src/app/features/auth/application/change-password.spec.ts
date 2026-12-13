import { TestBed } from '@angular/core/testing';
import { Session } from '../../../core/session/session';
import { aTemporaryPasswordSession } from '../../../core/session/testing';
import { AuthRepository } from '../domain/auth-repository';
import { FakeAuthRepository } from '../testing/fake-auth-repository';
import { ChangePassword } from './change-password';

describe('ChangePassword', () => {
  const change = { currentPassword: 'temporal-1', newPassword: 'definitiva-2' };
  let repository: FakeAuthRepository;
  let session: Session;
  let useCase: ChangePassword;

  beforeEach(() => {
    sessionStorage.clear();
    repository = new FakeAuthRepository();
    TestBed.configureTestingModule({
      providers: [ChangePassword, { provide: AuthRepository, useValue: repository }],
    });
    session = TestBed.inject(Session);
    session.start(aTemporaryPasswordSession());
    useCase = TestBed.inject(ChangePassword);
  });

  afterEach(() => sessionStorage.clear());

  it('sends both passwords to the repository', async () => {
    await useCase.execute(change);

    expect(repository.changes).toEqual([change]);
  });

  it('clears the temporary password flag of the session', async () => {
    await useCase.execute(change);

    expect(session.user()?.mustChangePassword).toBe(false);
  });

  it('keeps the flag when the change is rejected', async () => {
    repository.changeFailure = 'wrong_current_password';

    await expect(useCase.execute(change)).rejects.toMatchObject({
      reason: 'wrong_current_password',
    });

    expect(session.user()?.mustChangePassword).toBe(true);
  });
});
