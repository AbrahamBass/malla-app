import { shiftSelection, visibleDates } from './visible-dates';

describe('visibleDates', () => {
  it('returns only the selected day in day mode', () => {
    expect(visibleDates('day', '2026-10-08')).toEqual(['2026-10-08']);
  });

  it('returns the whole week from Monday to Sunday in week mode', () => {
    expect(visibleDates('week', '2026-10-08')).toEqual([
      '2026-10-05',
      '2026-10-06',
      '2026-10-07',
      '2026-10-08',
      '2026-10-09',
      '2026-10-10',
      '2026-10-11',
    ]);
  });

  it('keeps the same week when the selected day is a Monday or a Sunday', () => {
    const fromMonday = visibleDates('week', '2026-10-05');
    const fromSunday = visibleDates('week', '2026-10-11');

    expect(fromMonday).toEqual(fromSunday);
    expect(fromMonday[0]).toBe('2026-10-05');
    expect(fromMonday[6]).toBe('2026-10-11');
  });

  it('crosses month and year boundaries', () => {
    expect(visibleDates('week', '2027-01-01')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });
});

describe('shiftSelection', () => {
  it('moves one week in week mode', () => {
    expect(shiftSelection('week', '2026-10-08', 'next')).toBe('2026-10-15');
    expect(shiftSelection('week', '2026-10-08', 'previous')).toBe('2026-10-01');
  });

  it('moves one day in day mode', () => {
    expect(shiftSelection('day', '2026-10-31', 'next')).toBe('2026-11-01');
    expect(shiftSelection('day', '2026-11-01', 'previous')).toBe('2026-10-31');
  });
});
