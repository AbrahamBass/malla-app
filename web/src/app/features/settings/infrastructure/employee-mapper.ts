import { StaffRole } from '../../../core/session/user-session';
import { Employee, NewEmployee } from '../domain/employee';
import { EmployeeDto, RoleDto } from './employee-dto';

export function toRole(role: RoleDto): StaffRole {
  return role === 'Admin' ? 'admin' : 'receptionist';
}

export function toEmployee(dto: EmployeeDto): Employee {
  return { ...dto, role: toRole(dto.role) };
}

export function toNewEmployeeDto(employee: NewEmployee): Omit<NewEmployee, 'role'> & {
  readonly role: RoleDto;
} {
  return { ...employee, role: employee.role === 'admin' ? 'Admin' : 'Receptionist' };
}
