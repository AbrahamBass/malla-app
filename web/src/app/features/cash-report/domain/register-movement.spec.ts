import { aMovement } from '../testing/a-movement';
import { InvalidMovementError } from './invalid-movement-error';
import { NewMovementRequest, registerMovement } from './register-movement';

const today = new Date(2026, 9, 8, 10, 0);

const request: NewMovementRequest = {
  date: '2026-10-08',
  concept: 'Bolsas de agua',
  type: 'expense',
  category: 'supplies',
  method: 'cash',
  amount: 25000,
};

function reasonOf(changes: Partial<NewMovementRequest>): string | undefined {
  try {
    registerMovement([], { ...request, ...changes }, today, 'movement-1');
  } catch (error) {
    return (error as InvalidMovementError).reason;
  }
  return undefined;
}

describe('registerMovement', () => {
  it('adds an active manual movement with the given id', () => {
    const result = registerMovement([], request, today, 'movement-7');

    expect(result).toEqual([
      {
        id: 'movement-7',
        date: '2026-10-08',
        concept: 'Bolsas de agua',
        type: 'expense',
        category: 'supplies',
        method: 'cash',
        amount: 25000,
        source: 'manual',
        status: 'active',
      },
    ]);
  });

  it('keeps the existing movements', () => {
    const existing = [aMovement()];

    const result = registerMovement(existing, request, today, 'movement-2');

    expect(result).toHaveLength(2);
    expect(result[0]).toBe(existing[0]);
  });

  it('trims the concept', () => {
    const result = registerMovement([], { ...request, concept: '  Hielo  ' }, today, 'movement-1');

    expect(result[0].concept).toBe('Hielo');
  });

  it('accepts a movement dated today or in the past', () => {
    expect(reasonOf({ date: '2026-10-08' })).toBeUndefined();
    expect(reasonOf({ date: '2026-09-01' })).toBeUndefined();
  });

  it('accepts an income with an income category', () => {
    expect(reasonOf({ type: 'income', category: 'sales' })).toBeUndefined();
  });

  it('rejects a blank concept', () => {
    expect(reasonOf({ concept: '   ' })).toBe('concept');
  });

  it.each([0, -10, 1.5, null])('rejects the amount %s', (amount) => {
    expect(reasonOf({ amount })).toBe('amount');
  });

  it('rejects a category that does not belong to the type', () => {
    expect(reasonOf({ type: 'income', category: 'payroll' })).toBe('category');
  });

  it('rejects the reserved booking category', () => {
    expect(reasonOf({ type: 'income', category: 'booking' })).toBe('category');
  });

  it('rejects a date in the future', () => {
    expect(reasonOf({ date: '2026-10-09' })).toBe('date');
  });

  it('does not mutate the list', () => {
    const existing = [aMovement()];

    registerMovement(existing, request, today, 'movement-2');

    expect(existing).toHaveLength(1);
  });
});
