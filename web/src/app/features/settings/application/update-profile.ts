import { inject, Injectable } from '@angular/core';
import { Session } from '../../../core/session/session';
import { EmployeeProfile } from '../domain/employee';
import { ProfileRepository } from '../domain/profile-repository';

@Injectable()
export class UpdateProfile {
  private readonly repository = inject(ProfileRepository);
  private readonly session = inject(Session);

  async execute(profile: EmployeeProfile): Promise<void> {
    this.session.updateUser(await this.repository.update(profile));
  }
}
