import { UserSession } from '../../../core/session/user-session';
import { LoginDto } from './auth-dto';

export function toUserSession(dto: LoginDto): UserSession {
  return {
    token: dto.accessToken,
    expiresAt: dto.expiresAt,
    user: { ...dto.user, role: dto.user.role === 'Admin' ? 'admin' : 'receptionist' },
  };
}
