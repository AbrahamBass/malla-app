import { aBookingIncome, aMovement, aVoidedMovement } from '../testing/a-movement';
import { MovementNotVoidableError } from './movement-not-voidable-error';
import { voidMovement } from './void-movement';

function reasonOf(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    return (error as MovementNotVoidableError).reason;
  }
  return undefined;
}

describe('voidMovement', () => {
  const manual = aMovement({ id: 'movement-1' });
  const other = aMovement({ id: 'movement-3', concept: 'Hielo' });

  it('marks a manual movement as voided with the reason', () => {
    const result = voidMovement([manual, other], 'movement-1', 'Se registró dos veces');

    expect(result[0]).toEqual({ ...manual, status: 'voided', voidReason: 'Se registró dos veces' });
    expect(result[1]).toBe(other);
  });

  it('trims the reason', () => {
    const result = voidMovement([manual], 'movement-1', '  Error de monto  ');

    expect(result[0]).toMatchObject({ voidReason: 'Error de monto' });
  });

  it('does not mutate the list', () => {
    const list = [manual];

    voidMovement(list, 'movement-1', 'Error');

    expect(list[0].status).toBe('active');
  });

  it('rejects a movement that comes from a booking', () => {
    const booking = aBookingIncome();

    expect(reasonOf(() => voidMovement([booking], booking.id, 'Error'))).toBe('booking_origin');
  });

  it('rejects a movement that is already voided', () => {
    const voided = aVoidedMovement();

    expect(reasonOf(() => voidMovement([voided], voided.id, 'Otra vez'))).toBe('already_voided');
  });

  it('rejects a blank reason', () => {
    expect(reasonOf(() => voidMovement([manual], 'movement-1', '   '))).toBe('missing_reason');
  });

  it('rejects an unknown movement', () => {
    expect(reasonOf(() => voidMovement([manual], 'movement-99', 'Error'))).toBe('not_found');
  });
});
