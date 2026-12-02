export type RoleDto = 'Admin' | 'Receptionist';

export interface EmployeeDto {
  readonly id: string;
  readonly fullName: string;
  readonly username: string;
  readonly role: RoleDto;
}
