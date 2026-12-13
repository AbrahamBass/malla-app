export type ChangePasswordFailure = 'wrong_current_password' | 'unavailable';

export class ChangePasswordError extends Error {
  constructor(readonly reason: ChangePasswordFailure) {
    super(reason);
  }
}
