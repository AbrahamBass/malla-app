import { bookableHours } from './bookable-hours';

describe('bookableHours', () => {
  const range = { startHour: 8, endHour: 12 };
  const open = {
    weekday: 'thursday',
    isActive: true,
    opensAt: '08:30',
    closesAt: '11:45',
  } as const;
  const now = new Date(2026, 9, 8, 10, 15);

  it('offers only whole hours inside the schedule', () => {
    expect(bookableHours({ date: '2026-10-09', schedule: open }, range, now)).toEqual([9, 10]);
  });

  it('skips the hours that already passed today', () => {
    expect(bookableHours({ date: '2026-10-08', schedule: open }, range, now)).toEqual([10]);
  });

  it('offers nothing in the past', () => {
    expect(bookableHours({ date: '2026-10-07', schedule: open }, range, now)).toEqual([]);
  });

  it('offers nothing on a closed day', () => {
    const closed = { ...open, isActive: false };

    expect(bookableHours({ date: '2026-10-09', schedule: closed }, range, now)).toEqual([]);
  });
});
