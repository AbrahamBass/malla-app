import { UserRole, UserSession } from '../../../core/session/user-session';
import { LoginDto, UserDto } from './auth-dto';

const ROLES: Readonly<Record<UserDto['role'], UserRole>> = {
  Admin: 'admin',
  Receptionist: 'receptionist',
  Platform: 'platform',
};

export function toUserSession(dto: LoginDto): UserSession {
  return {
    token: dto.accessToken,
    expiresAt: dto.expiresAt,
    user: { ...dto.user, role: ROLES[dto.user.role] },
  };
}
