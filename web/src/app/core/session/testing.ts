import { UserRole, UserSession } from './user-session';

export function aSession(
  role: UserRole = 'admin',
  expiresAt = '2999-01-01T00:00:00Z',
): UserSession {
  return {
    token: 'test-token',
    expiresAt,
    user: { fullName: 'Ana Gómez', username: 'agomez', role, businessName: 'Club' },
  };
}
