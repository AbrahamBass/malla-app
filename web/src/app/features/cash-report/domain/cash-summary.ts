import { CashMovement, isActiveMovement } from './cash-movement';
import { PAYMENT_METHODS, PaymentMethod } from './payment-method';

export interface CashSummary {
  readonly income: number;
  readonly expense: number;
  readonly balance: number;
  readonly byMethod: Readonly<Record<PaymentMethod, number>>;
}

function signedAmount(movement: CashMovement): number {
  return movement.type === 'income' ? movement.amount : -movement.amount;
}

export function summarize(movements: readonly CashMovement[]): CashSummary {
  const active = movements.filter(isActiveMovement);
  const income = active
    .filter((movement) => movement.type === 'income')
    .reduce((total, movement) => total + movement.amount, 0);
  const expense = active
    .filter((movement) => movement.type === 'expense')
    .reduce((total, movement) => total + movement.amount, 0);
  const byMethod = Object.fromEntries(
    PAYMENT_METHODS.map((method) => [
      method,
      active
        .filter((movement) => movement.method === method)
        .reduce((total, movement) => total + signedAmount(movement), 0),
    ]),
  ) as Record<PaymentMethod, number>;
  return { income, expense, balance: income - expense, byMethod };
}
