import { UserSession } from '../../../core/session/user-session';
import { Credentials } from './credentials';

export abstract class AuthRepository {
  abstract signIn(credentials: Credentials): Promise<UserSession>;
}
