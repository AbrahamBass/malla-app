import {
  isValidRange,
  MINUTES_PER_DAY,
  splitTime,
  timeToMinutes,
  toTimeOfDay,
} from './time-of-day';

describe('isValidRange', () => {
  it('accepts a closing time after the opening time', () => {
    expect(isValidRange('08:00', '22:00')).toBe(true);
  });

  it('rejects equal times', () => {
    expect(isValidRange('08:00', '08:00')).toBe(false);
  });

  it('rejects a closing time before the opening time', () => {
    expect(isValidRange('22:00', '08:00')).toBe(false);
  });

  it('compares minutes within the same hour', () => {
    expect(isValidRange('09:15', '09:45')).toBe(true);
  });
});

describe('timeToMinutes', () => {
  it('counts minutes since midnight', () => {
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('01:30')).toBe(90);
    expect(timeToMinutes('23:45')).toBe(1425);
  });

  it('keeps a whole day above the latest selectable time', () => {
    expect(MINUTES_PER_DAY).toBe(1440);
    expect(timeToMinutes('23:45')).toBeLessThan(MINUTES_PER_DAY);
  });
});

describe('time parts', () => {
  it('splits a time into hours and minutes', () => {
    expect(splitTime('07:30')).toEqual({ hours: 7, minutes: 30 });
  });

  it('pads hours and minutes with zeros', () => {
    expect(toTimeOfDay({ hours: 7, minutes: 5 })).toBe('07:05');
  });
});
