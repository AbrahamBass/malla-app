import { aBookingIncome, aMovement, aVoidedMovement } from '../testing/a-movement';
import { summarize } from './cash-summary';

describe('summarize', () => {
  it('is all zeros for an empty list', () => {
    expect(summarize([])).toEqual({
      income: 0,
      expense: 0,
      balance: 0,
      byMethod: { cash: 0, card_terminal: 0, transfer: 0, other: 0 },
    });
  });

  it('adds incomes and expenses and computes the balance', () => {
    const summary = summarize([
      aBookingIncome({ amount: 80000 }),
      aMovement({ id: 'movement-3', type: 'income', category: 'sales', amount: 20000 }),
      aMovement({ id: 'movement-4', amount: 30000 }),
    ]);

    expect(summary).toMatchObject({ income: 100000, expense: 30000, balance: 70000 });
  });

  it('shows a negative balance when expenses are higher', () => {
    const summary = summarize([aMovement({ amount: 50000 })]);

    expect(summary.balance).toBe(-50000);
  });

  it('computes the net amount per payment method', () => {
    const summary = summarize([
      aBookingIncome({ amount: 80000, method: 'card_terminal' }),
      aMovement({ id: 'movement-3', type: 'income', category: 'sales', amount: 20000 }),
      aMovement({ id: 'movement-4', amount: 30000 }),
      aMovement({ id: 'movement-5', amount: 100000, method: 'transfer' }),
    ]);

    expect(summary.byMethod).toEqual({
      cash: -10000,
      card_terminal: 80000,
      transfer: -100000,
      other: 0,
    });
  });

  it('excludes voided movements from every total', () => {
    const summary = summarize([
      aMovement({ amount: 30000 }),
      aVoidedMovement({ id: 'movement-9' }),
    ]);

    expect(summary).toMatchObject({ expense: 30000, balance: -30000 });
    expect(summary.byMethod.cash).toBe(-30000);
  });
});
