export interface LoginDto {
  readonly accessToken: string;
  readonly expiresAt: string;
  readonly user: {
    readonly fullName: string;
    readonly username: string;
    readonly role: 'Admin' | 'Receptionist';
    readonly businessName: string;
  };
}
