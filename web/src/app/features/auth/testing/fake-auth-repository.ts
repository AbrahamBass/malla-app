import { aSession } from '../../../core/session/testing';
import { UserSession } from '../../../core/session/user-session';
import { AuthRepository } from '../domain/auth-repository';
import { SignInError, SignInFailure } from '../domain/sign-in-error';

export class FakeAuthRepository extends AuthRepository {
  failure: SignInFailure | null = null;

  async signIn(): Promise<UserSession> {
    if (this.failure) {
      throw new SignInError(this.failure);
    }
    return aSession();
  }
}
