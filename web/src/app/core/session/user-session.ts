export type UserRole = 'admin' | 'receptionist';

export interface SessionUser {
  readonly fullName: string;
  readonly username: string;
  readonly role: UserRole;
  readonly businessName: string;
}

export interface UserSession {
  readonly token: string;
  readonly expiresAt: string;
  readonly user: SessionUser;
}
