import { SessionUser } from '../../../core/session/user-session';
import { EmployeeProfile } from './employee';

export abstract class ProfileRepository {
  abstract update(profile: EmployeeProfile): Promise<SessionUser>;
}
