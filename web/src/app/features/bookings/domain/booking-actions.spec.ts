import { aBooking, aBookingDetail } from '../testing/builders';
import { availableChanges, canFinish } from './booking-actions';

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

describe('canFinish', () => {
  const started = new Date(2026, 9, 8, 18, 0);
  const paid = aBookingDetail({
    date: '2026-10-08',
    from: '18:00',
    status: 'confirmed',
    paidAmount: 80000,
    pendingAmount: 0,
  });

  it('allows finishing a started, confirmed and fully paid booking', () => {
    expect(canFinish(paid, started)).toBe(true);
  });

  it('does not allow finishing while money is still owed', () => {
    expect(canFinish({ ...paid, paidAmount: 79000, pendingAmount: 1000 }, started)).toBe(false);
  });

  it('does not allow finishing before the booking starts', () => {
    expect(canFinish(paid, new Date(2026, 9, 8, 17, 59))).toBe(false);
  });

  it.each(['pending', 'completed', 'cancelled', 'no_show'] as const)(
    'does not allow finishing a %s booking',
    (status) => {
      expect(canFinish({ ...paid, status }, started)).toBe(false);
    },
  );
});
