export type SignInFailure = 'invalid_credentials' | 'too_many_attempts' | 'unavailable';

export class SignInError extends Error {
  constructor(readonly reason: SignInFailure) {
    super(reason);
  }
}
