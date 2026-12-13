import { aSession } from '../../../core/session/testing';
import { UserSession } from '../../../core/session/user-session';
import { AuthRepository } from '../domain/auth-repository';
import { ChangePasswordError, ChangePasswordFailure } from '../domain/change-password-error';
import { PasswordChange } from '../domain/password-change';
import { SignInError, SignInFailure } from '../domain/sign-in-error';

export class FakeAuthRepository extends AuthRepository {
  failure: SignInFailure | null = null;
  changeFailure: ChangePasswordFailure | null = null;
  session: UserSession = aSession();
  readonly changes: PasswordChange[] = [];

  async signIn(): Promise<UserSession> {
    if (this.failure) {
      throw new SignInError(this.failure);
    }
    return this.session;
  }

  async changePassword(change: PasswordChange): Promise<void> {
    if (this.changeFailure) {
      throw new ChangePasswordError(this.changeFailure);
    }
    this.changes.push(change);
  }
}
