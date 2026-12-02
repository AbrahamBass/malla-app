import { isoDateInDays } from '../../../shared/domain/iso-date';
import { summarize } from '../domain/cash-summary';
import { MOVEMENT_CATEGORIES } from '../domain/movement-category';
import { createSampleMovements } from './sample-data';

describe('sample movements', () => {
  const today = new Date(2026, 9, 8);
  const movements = createSampleMovements(today);

  it('has unique ids', () => {
    expect(new Set(movements.map((movement) => movement.id)).size).toBe(movements.length);
  });

  it('is dated between the last month and today', () => {
    const oldest = isoDateInDays(-30, today);
    const latest = isoDateInDays(0, today);

    expect(movements.every((movement) => movement.date >= oldest && movement.date <= latest)).toBe(
      true,
    );
  });

  it('only uses known categories', () => {
    expect(movements.every((movement) => MOVEMENT_CATEGORIES.includes(movement.category))).toBe(
      true,
    );
  });

  it('marks the booking payments as incomes from bookings', () => {
    const fromBookings = movements.filter((movement) => movement.source === 'booking');

    expect(fromBookings.length).toBeGreaterThan(0);
    expect(
      fromBookings.every(
        (movement) => movement.type === 'income' && movement.category === 'booking',
      ),
    ).toBe(true);
  });

  it('includes manual incomes, manual expenses and voided movements', () => {
    expect(movements.some((m) => m.source === 'manual' && m.type === 'income')).toBe(true);
    expect(movements.some((m) => m.source === 'manual' && m.type === 'expense')).toBe(true);
    expect(movements.some((m) => m.status === 'voided')).toBe(true);
  });

  it('gives every voided movement a reason', () => {
    expect(
      movements.every((movement) => movement.status !== 'voided' || movement.voidReason.length > 0),
    ).toBe(true);
  });

  it('uses every payment method', () => {
    const methods = new Set(movements.map((movement) => movement.method));

    expect(methods.size).toBe(4);
  });

  it('has a positive balance for the sample period', () => {
    expect(summarize(movements).balance).toBeGreaterThan(0);
  });
});
