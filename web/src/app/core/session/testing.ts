import { UserRole, UserSession } from './user-session';

export function aSession(
  role: UserRole = 'admin',
  expiresAt = '2999-01-01T00:00:00Z',
): UserSession {
  return {
    token: 'test-token',
    expiresAt,
    user: {
      fullName: 'Ana Gómez',
      username: 'agomez',
      role,
      businessName: 'Club',
      mustChangePassword: false,
    },
  };
}

export function aTemporaryPasswordSession(role: UserRole = 'admin'): UserSession {
  const session = aSession(role);
  return { ...session, user: { ...session.user, mustChangePassword: true } };
}
