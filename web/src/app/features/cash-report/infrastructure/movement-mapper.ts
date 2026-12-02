import { CashMovement } from '../domain/cash-movement';
import { MovementCategory } from '../domain/movement-category';
import { NewMovementRequest } from '../domain/register-movement';
import { PaymentMethod } from '../domain/payment-method';
import { MovementDto } from './movement-dto';

const CATEGORIES: Readonly<Record<string, MovementCategory>> = {
  booking: 'booking',
  sales: 'sales',
  otherIncome: 'other_income',
  payroll: 'payroll',
  supplies: 'supplies',
  utilities: 'utilities',
  rent: 'rent',
  maintenance: 'maintenance',
  otherExpense: 'other_expense',
};

const METHODS: Readonly<Record<string, PaymentMethod>> = {
  cash: 'cash',
  cardTerminal: 'card_terminal',
  transfer: 'transfer',
  qr: 'transfer',
  other: 'other',
};

export function toMovement({ voidReason, category, method, ...dto }: MovementDto): CashMovement {
  const movement = {
    ...dto,
    category: CATEGORIES[category] ?? 'other_expense',
    method: METHODS[method] ?? 'other',
  };
  return voidReason === null
    ? { ...movement, status: 'active' }
    : { ...movement, status: 'voided', voidReason };
}

function toApiName(names: Readonly<Record<string, string>>, value: string): string {
  return Object.keys(names).find((name) => names[name] === value) ?? value;
}

export function toNewMovementDto({ category, method, ...request }: NewMovementRequest) {
  return {
    ...request,
    category: toApiName(CATEGORIES, category),
    method: toApiName(METHODS, method),
  };
}
