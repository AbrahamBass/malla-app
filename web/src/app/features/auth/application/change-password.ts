import { inject, Injectable } from '@angular/core';
import { Session } from '../../../core/session/session';
import { AuthRepository } from '../domain/auth-repository';
import { PasswordChange } from '../domain/password-change';

@Injectable()
export class ChangePassword {
  private readonly repository = inject(AuthRepository);
  private readonly session = inject(Session);

  async execute(change: PasswordChange): Promise<void> {
    await this.repository.changePassword(change);
    this.session.completePasswordChange();
  }
}
