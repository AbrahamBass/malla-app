export type UserRole = 'admin' | 'receptionist' | 'platform';

export type StaffRole = Exclude<UserRole, 'platform'>;

export interface SessionUser {
  readonly fullName: string;
  readonly username: string;
  readonly role: UserRole;
  readonly businessName: string;
  readonly mustChangePassword: boolean;
}

export interface UserSession {
  readonly token: string;
  readonly expiresAt: string;
  readonly user: SessionUser;
}
