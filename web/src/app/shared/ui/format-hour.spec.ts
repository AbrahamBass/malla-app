import { formatHour, formatTime } from './format-hour';

describe('formatHour', () => {
  it('shows midnight as 12 AM', () => {
    expect(formatHour(0)).toBe('12 AM');
  });

  it('shows morning hours with AM', () => {
    expect(formatHour(1)).toBe('1 AM');
    expect(formatHour(9)).toBe('9 AM');
    expect(formatHour(11)).toBe('11 AM');
  });

  it('shows noon as 12 PM', () => {
    expect(formatHour(12)).toBe('12 PM');
  });

  it('shows afternoon and evening hours with PM', () => {
    expect(formatHour(13)).toBe('1 PM');
    expect(formatHour(15)).toBe('3 PM');
    expect(formatHour(23)).toBe('11 PM');
  });

  it('shows the end of the day as 12 AM', () => {
    expect(formatHour(24)).toBe('12 AM');
  });
});

describe('formatTime', () => {
  it('keeps the minutes', () => {
    expect(formatTime('15:00')).toBe('3:00 PM');
    expect(formatTime('18:30')).toBe('6:30 PM');
    expect(formatTime('09:05')).toBe('9:05 AM');
  });

  it('handles midnight and noon', () => {
    expect(formatTime('00:00')).toBe('12:00 AM');
    expect(formatTime('12:15')).toBe('12:15 PM');
  });
});
