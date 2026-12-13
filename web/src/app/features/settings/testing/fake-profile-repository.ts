import { SessionUser } from '../../../core/session/user-session';
import { EmployeeProfile } from '../domain/employee';
import { ProfileRepository } from '../domain/profile-repository';

export class FakeProfileRepository extends ProfileRepository {
  async update(profile: EmployeeProfile): Promise<SessionUser> {
    return { ...profile, role: 'admin', businessName: 'Club', mustChangePassword: false };
  }
}
