import { DaySchedule } from '../../../shared/domain/day-schedule';
import { Weekday } from '../../../shared/domain/weekday';
import { closedParts, DEFAULT_HOUR_RANGE, visibleHourRange } from './hour-range';

function aDay(weekday: Weekday, changes: Partial<DaySchedule> = {}): DaySchedule {
  return { weekday, isActive: true, opensAt: '08:00', closesAt: '22:00', ...changes };
}

describe('visibleHourRange', () => {
  it('spans the earliest opening to the latest closing of the active days', () => {
    const week = [
      aDay('monday', { opensAt: '09:00', closesAt: '21:00' }),
      aDay('tuesday', { opensAt: '07:00', closesAt: '23:00' }),
    ];

    expect(visibleHourRange(week)).toEqual({ startHour: 7, endHour: 23 });
  });

  it('rounds partial hours outwards', () => {
    const week = [aDay('monday', { opensAt: '08:30', closesAt: '21:15' })];

    expect(visibleHourRange(week)).toEqual({ startHour: 8, endHour: 22 });
  });

  it('ignores inactive days', () => {
    const week = [
      aDay('monday', { opensAt: '10:00', closesAt: '20:00' }),
      aDay('sunday', { isActive: false, opensAt: '05:00', closesAt: '23:45' }),
    ];

    expect(visibleHourRange(week)).toEqual({ startHour: 10, endHour: 20 });
  });

  it('ignores days with a reversed range', () => {
    const week = [
      aDay('monday', { opensAt: '10:00', closesAt: '20:00' }),
      aDay('tuesday', { opensAt: '22:00', closesAt: '06:00' }),
    ];

    expect(visibleHourRange(week)).toEqual({ startHour: 10, endHour: 20 });
  });

  it('falls back to the default range when no day is open', () => {
    expect(visibleHourRange([aDay('monday', { isActive: false })])).toEqual(DEFAULT_HOUR_RANGE);
    expect(visibleHourRange([])).toEqual(DEFAULT_HOUR_RANGE);
  });

  it('never goes past midnight', () => {
    expect(visibleHourRange([aDay('monday', { closesAt: '23:45' })]).endHour).toBe(24);
  });
});

describe('closedParts', () => {
  const range = { startHour: 8, endHour: 20 };

  it('covers the whole column when the day is inactive or missing', () => {
    const whole = [{ topPercent: 0, heightPercent: 100 }];

    expect(closedParts(aDay('monday', { isActive: false }), range)).toEqual(whole);
    expect(closedParts(undefined, range)).toEqual(whole);
  });

  it('has no closed part when the day opens and closes at the range limits', () => {
    expect(closedParts(aDay('monday', { opensAt: '08:00', closesAt: '20:00' }), range)).toEqual([]);
  });

  it('shades the hours before opening and after closing', () => {
    const parts = closedParts(aDay('monday', { opensAt: '11:00', closesAt: '17:00' }), range);

    expect(parts).toEqual([
      { topPercent: 0, heightPercent: 25 },
      { topPercent: 75, heightPercent: 25 },
    ]);
  });

  it('shades only the end when the day opens at the start of the range', () => {
    const parts = closedParts(aDay('monday', { opensAt: '08:00', closesAt: '14:00' }), range);

    expect(parts).toEqual([{ topPercent: 50, heightPercent: 50 }]);
  });
});
