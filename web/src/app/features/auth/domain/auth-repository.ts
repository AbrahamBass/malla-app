import { UserSession } from '../../../core/session/user-session';
import { Credentials } from './credentials';
import { PasswordChange } from './password-change';

export abstract class AuthRepository {
  abstract signIn(credentials: Credentials): Promise<UserSession>;
  abstract changePassword(change: PasswordChange): Promise<void>;
}
