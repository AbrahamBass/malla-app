import { DaySchedule } from '../../../shared/domain/day-schedule';
import { isDayScheduleValid, updateDay } from './day-schedule';

function aDay(changes: Partial<DaySchedule> = {}): DaySchedule {
  return { weekday: 'monday', isActive: true, opensAt: '08:00', closesAt: '22:00', ...changes };
}

describe('isDayScheduleValid', () => {
  it('accepts an active day with a valid range', () => {
    expect(isDayScheduleValid(aDay())).toBe(true);
  });

  it('rejects an active day with a reversed range', () => {
    expect(isDayScheduleValid(aDay({ opensAt: '22:00', closesAt: '08:00' }))).toBe(false);
  });

  it('ignores the range of an inactive day', () => {
    expect(isDayScheduleValid(aDay({ isActive: false, opensAt: '22:00', closesAt: '08:00' }))).toBe(
      true,
    );
  });
});

describe('updateDay', () => {
  it('changes only the requested weekday', () => {
    const week = [aDay(), aDay({ weekday: 'tuesday' })];

    const updated = updateDay(week, 'tuesday', { isActive: false });

    expect(updated[0]).toEqual(week[0]);
    expect(updated[1].isActive).toBe(false);
  });

  it('does not mutate the original week', () => {
    const week = [aDay()];

    updateDay(week, 'monday', { opensAt: '10:00' });

    expect(week[0].opensAt).toBe('08:00');
  });
});
