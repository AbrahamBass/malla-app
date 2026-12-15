import { CashMovement } from '../domain/cash-movement';
import { summarizeTotals } from '../domain/cash-summary';
import { MovementFilter } from '../domain/movement-filter';
import { MovementPage, MovementQuery, PAGE_SIZE } from '../domain/movement-page';
import { MovementPageDto } from './movement-page-dto';
import { MovementCategory } from '../domain/movement-category';
import { NewMovementRequest } from '../domain/register-movement';
import { PaymentMethod } from '../domain/payment-method';
import { MovementDto } from './movement-dto';

const CATEGORIES: Readonly<Record<string, MovementCategory>> = {
  booking: 'booking',
  class: 'class',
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

export function toMovementPage({ items, total, totals }: MovementPageDto): MovementPage {
  const amounts = totals.map(({ type, method, total: amount }) => ({
    type,
    method: METHODS[method] ?? 'other',
    amount,
  }));
  return { movements: items.map(toMovement), total, summary: summarizeTotals(amounts) };
}

function toFilterParams({ from, to, type, method, category, search }: MovementFilter) {
  return {
    from,
    to,
    type,
    method: method && toApiName(METHODS, method),
    category: category && toApiName(CATEGORIES, category),
    search: search.trim(),
  };
}

export function toQueryParams({ filter, page }: MovementQuery): Record<string, string | number> {
  const entries = Object.entries(toFilterParams(filter)).flatMap(([name, value]) =>
    value ? [[name, value]] : [],
  );
  return { ...Object.fromEntries(entries), page, pageSize: PAGE_SIZE };
}
