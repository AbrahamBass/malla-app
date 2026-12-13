import { StaffRole, UserRole } from '../../../core/session/user-session';

export const COURT_CATEGORIES = ['Fútbol', 'Pádel', 'Tenis', 'Baloncesto', 'Voleibol'] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  receptionist: 'Recepcionista',
  platform: 'Plataforma',
};

export const EMPLOYEE_ROLES: readonly { readonly value: StaffRole; readonly label: string }[] = [
  { value: 'admin', label: ROLE_LABELS.admin },
  { value: 'receptionist', label: ROLE_LABELS.receptionist },
];

export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,60}$/;
