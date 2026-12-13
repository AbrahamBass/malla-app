export interface UserDto {
  readonly fullName: string;
  readonly username: string;
  readonly role: 'Admin' | 'Receptionist' | 'Platform';
  readonly businessName: string;
  readonly mustChangePassword: boolean;
}

export interface LoginDto {
  readonly accessToken: string;
  readonly expiresAt: string;
  readonly user: UserDto;
}

export interface ChangePasswordDto {
  readonly currentPassword: string;
  readonly newPassword: string;
}
