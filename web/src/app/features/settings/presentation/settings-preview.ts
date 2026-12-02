export interface ProfilePreview {
  readonly fullName: string;
  readonly roleName: string;
  readonly username: string;
}

export interface PaymentPolicyRow {
  readonly name: string;
  readonly percentage: number;
}

export interface CourtRow {
  readonly name: string;
  readonly category: string;
  readonly hourlyPrice: number;
  readonly policyName: string;
}

export interface EmployeeRow {
  readonly fullName: string;
  readonly username: string;
  readonly roleName: string;
}

export const PROFILE_PREVIEW: ProfilePreview = {
  fullName: 'Carlos Pérez',
  roleName: 'Administrador',
  username: 'cperez',
};

export const PAYMENT_POLICY_ROWS: readonly PaymentPolicyRow[] = [
  { name: 'Pago total', percentage: 100 },
  { name: 'Anticipo', percentage: 50 },
];

export const COURT_ROWS: readonly CourtRow[] = [
  { name: 'Cancha 1', category: 'Fútbol', hourlyPrice: 80000, policyName: 'Pago total' },
  { name: 'Pádel A', category: 'Pádel', hourlyPrice: 60000, policyName: 'Anticipo' },
];

export const EMPLOYEE_ROWS: readonly EmployeeRow[] = [
  { fullName: 'Laura Gómez', username: 'lgomez', roleName: 'Recepcionista' },
  { fullName: 'Andrés Rojas', username: 'arojas', roleName: 'Administrador' },
];
