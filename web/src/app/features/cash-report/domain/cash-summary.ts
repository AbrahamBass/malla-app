import { CashMovement, isActiveMovement } from './cash-movement';
import { PAYMENT_METHODS, PaymentMethod } from './payment-method';

export interface CashSummary {
  readonly income: number;
  readonly expense: number;
  readonly balance: number;
  readonly byMethod: Readonly<Record<PaymentMethod, number>>;
}

export type CashTotal = Pick<CashMovement, 'type' | 'method' | 'amount'>;

function signedAmount({ type, amount }: CashTotal): number {
  return type === 'income' ? amount : -amount;
}

function sum(totals: readonly CashTotal[], amountOf: (total: CashTotal) => number): number {
  return totals.reduce((result, total) => result + amountOf(total), 0);
}

export function summarizeTotals(totals: readonly CashTotal[]): CashSummary {
  const income = sum(
    totals.filter((total) => total.type === 'income'),
    (total) => total.amount,
  );
  const expense = sum(
    totals.filter((total) => total.type === 'expense'),
    (total) => total.amount,
  );
  const byMethod = Object.fromEntries(
    PAYMENT_METHODS.map((method) => [
      method,
      sum(
        totals.filter((total) => total.method === method),
        signedAmount,
      ),
    ]),
  ) as Record<PaymentMethod, number>;
  return { income, expense, balance: income - expense, byMethod };
}

export function summarize(movements: readonly CashMovement[]): CashSummary {
  return summarizeTotals(movements.filter(isActiveMovement));
}
