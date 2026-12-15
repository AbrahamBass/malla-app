import { MovementType } from './movement-type';

export const EXPENSE_CATEGORIES = [
  'payroll',
  'supplies',
  'utilities',
  'rent',
  'maintenance',
  'other_expense',
] as const;

export const MANUAL_INCOME_CATEGORIES = ['sales', 'other_income'] as const;

export const MOVEMENT_CATEGORIES = [
  'booking',
  'class',
  ...MANUAL_INCOME_CATEGORIES,
  ...EXPENSE_CATEGORIES,
] as const;

export type MovementCategory = (typeof MOVEMENT_CATEGORIES)[number];

export const MANUAL_CATEGORIES_BY_TYPE: Readonly<
  Record<MovementType, readonly MovementCategory[]>
> = {
  income: MANUAL_INCOME_CATEGORIES,
  expense: EXPENSE_CATEGORIES,
};

export function isCategoryAllowed(type: MovementType, category: MovementCategory): boolean {
  return MANUAL_CATEGORIES_BY_TYPE[type].includes(category);
}
