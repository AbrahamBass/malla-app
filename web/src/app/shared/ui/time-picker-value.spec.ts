import { dateToTime, timeToDate } from './time-picker-value';

describe('time picker value', () => {
  it('converts a time of day to a date with those hours and minutes', () => {
    const date = timeToDate('07:45');

    expect([date.getHours(), date.getMinutes(), date.getSeconds()]).toEqual([7, 45, 0]);
  });

  it('converts a date back to a padded time of day', () => {
    expect(dateToTime(new Date(2026, 0, 1, 7, 5))).toBe('07:05');
  });

  it('round trips', () => {
    expect(dateToTime(timeToDate('23:15'))).toBe('23:15');
  });
});
