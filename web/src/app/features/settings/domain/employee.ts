import { StaffRole } from '../../../core/session/user-session';

export interface EmployeeProfile {
  readonly fullName: string;
  readonly username: string;
}

export interface NewEmployee extends EmployeeProfile {
  readonly password: string;
  readonly role: StaffRole;
}

export interface Employee extends EmployeeProfile {
  readonly id: string;
  readonly role: StaffRole;
}
