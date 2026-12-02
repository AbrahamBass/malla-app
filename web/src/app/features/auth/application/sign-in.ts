import { inject, Injectable } from '@angular/core';
import { Session } from '../../../core/session/session';
import { AuthRepository } from '../domain/auth-repository';
import { Credentials } from '../domain/credentials';

@Injectable()
export class SignIn {
  private readonly repository = inject(AuthRepository);
  private readonly session = inject(Session);

  async execute(credentials: Credentials): Promise<void> {
    this.session.start(await this.repository.signIn(credentials));
  }
}
