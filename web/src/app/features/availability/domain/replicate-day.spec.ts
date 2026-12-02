import { DaySchedule } from '../../../shared/domain/day-schedule';
import { replicateDay } from './replicate-day';

const week: readonly DaySchedule[] = [
  { weekday: 'monday', isActive: true, opensAt: '09:00', closesAt: '18:00' },
  { weekday: 'tuesday', isActive: false, opensAt: '08:00', closesAt: '22:00' },
  { weekday: 'wednesday', isActive: true, opensAt: '10:00', closesAt: '20:00' },
];

describe('replicateDay', () => {
  it('copies the source schedule to every other day', () => {
    const replicated = replicateDay(week, 'monday');

    expect(
      replicated.map(({ isActive, opensAt, closesAt }) => ({ isActive, opensAt, closesAt })),
    ).toEqual([
      { isActive: true, opensAt: '09:00', closesAt: '18:00' },
      { isActive: true, opensAt: '09:00', closesAt: '18:00' },
      { isActive: true, opensAt: '09:00', closesAt: '18:00' },
    ]);
  });

  it('replicates an inactive source as inactive days', () => {
    const replicated = replicateDay(week, 'tuesday');

    expect(replicated.every((day) => !day.isActive)).toBe(true);
  });

  it('keeps each weekday', () => {
    const replicated = replicateDay(week, 'monday');

    expect(replicated.map((day) => day.weekday)).toEqual(['monday', 'tuesday', 'wednesday']);
  });

  it('does not mutate the original week', () => {
    replicateDay(week, 'monday');

    expect(week[1]).toEqual({
      weekday: 'tuesday',
      isActive: false,
      opensAt: '08:00',
      closesAt: '22:00',
    });
  });

  it('returns an unchanged copy when the source weekday is missing', () => {
    const replicated = replicateDay(week, 'sunday');

    expect(replicated).toEqual(week);
    expect(replicated).not.toBe(week);
  });
});
