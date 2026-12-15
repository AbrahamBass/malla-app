import { aSession } from '../testing/builders';
import { groupByDay, shiftWeek, weekRangeOf } from './class-week';

describe('weekRangeOf', () => {
  it('goes from Monday to Sunday for any day of the week', () => {
    const week = { from: '2026-10-05', to: '2026-10-11' };

    expect(weekRangeOf('2026-10-05')).toEqual(week);
    expect(weekRangeOf('2026-10-08')).toEqual(week);
    expect(weekRangeOf('2026-10-11')).toEqual(week);
  });

  it('crosses month and year boundaries', () => {
    expect(weekRangeOf('2026-12-31')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(weekRangeOf('2026-11-01')).toEqual({ from: '2026-10-26', to: '2026-11-01' });
  });

  it('never exceeds the 31 days the API accepts', () => {
    const { from, to } = weekRangeOf('2026-10-08');

    expect((Date.parse(to) - Date.parse(from)) / 86_400_000).toBe(6);
  });
});

describe('shiftWeek', () => {
  it('moves a whole number of weeks', () => {
    expect(shiftWeek('2026-10-08', 1)).toBe('2026-10-15');
    expect(shiftWeek('2026-10-08', -2)).toBe('2026-09-24');
    expect(shiftWeek('2026-10-08', 0)).toBe('2026-10-08');
  });
});

describe('groupByDay', () => {
  it('returns nothing without sessions', () => {
    expect(groupByDay([])).toEqual([]);
  });

  it('groups the sessions by date in chronological order', () => {
    const friday = aSession({ id: 'f', date: '2026-10-09', startHour: 9 });
    const lateThursday = aSession({ id: 'l', date: '2026-10-08', startHour: 19 });
    const earlyThursday = aSession({ id: 'e', date: '2026-10-08', startHour: 7 });

    const days = groupByDay([friday, lateThursday, earlyThursday]);

    expect(days.map((day) => day.date)).toEqual(['2026-10-08', '2026-10-09']);
    expect(days[0].sessions.map((session) => session.id)).toEqual(['e', 'l']);
  });

  it('does not mutate the given list', () => {
    const sessions = [aSession({ id: 'b', startHour: 19 }), aSession({ id: 'a', startHour: 7 })];

    groupByDay(sessions);

    expect(sessions.map((session) => session.id)).toEqual(['b', 'a']);
  });
});
