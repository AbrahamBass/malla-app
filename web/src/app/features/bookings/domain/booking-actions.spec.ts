import { aBooking } from '../testing/builders';
import { availableChanges } from './booking-actions';

describe('availableChanges', () => {
  const booking = aBooking({ date: '2026-10-08', from: '18:00', status: 'confirmed' });

  it('only allows cancelling a confirmed booking that has not started', () => {
    expect(availableChanges(booking, new Date(2026, 9, 8, 17, 59))).toEqual(['cancelled']);
  });

  it('allows recording attendance once the booking starts', () => {
    expect(availableChanges(booking, new Date(2026, 9, 8, 18, 0))).toEqual([
      'completed',
      'no_show',
      'cancelled',
    ]);
  });

  it('asks to confirm a pending booking first', () => {
    const pending = { ...booking, status: 'pending' } as const;

    expect(availableChanges(pending, new Date(2026, 9, 9))).toEqual(['confirmed', 'cancelled']);
  });

  it.each(['completed', 'cancelled', 'no_show'] as const)('allows nothing once %s', (status) => {
    expect(availableChanges({ ...booking, status }, new Date(2026, 9, 9))).toEqual([]);
  });
});
