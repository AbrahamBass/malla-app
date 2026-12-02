import {
  addDaysToIso,
  fromIsoDate,
  isFutureDate,
  isoDateInDays,
  isPastDate,
  startOfWeekIso,
  toggleDate,
  toIsoDate,
  weekdayOfIso,
} from './iso-date';

describe('addDaysToIso', () => {
  it('moves forward and backward across months', () => {
    expect(addDaysToIso('2026-10-30', 3)).toBe('2026-11-02');
    expect(addDaysToIso('2026-11-02', -3)).toBe('2026-10-30');
  });

  it('crosses the year boundary', () => {
    expect(addDaysToIso('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('weekdayOfIso', () => {
  it.each([
    ['2026-10-05', 'monday'],
    ['2026-10-08', 'thursday'],
    ['2026-10-10', 'saturday'],
    ['2026-10-11', 'sunday'],
  ] as const)('%s is a %s', (date, weekday) => {
    expect(weekdayOfIso(date)).toBe(weekday);
  });
});

describe('startOfWeekIso', () => {
  it('returns the Monday of the week for any weekday', () => {
    expect(startOfWeekIso('2026-10-05')).toBe('2026-10-05');
    expect(startOfWeekIso('2026-10-08')).toBe('2026-10-05');
    expect(startOfWeekIso('2026-10-11')).toBe('2026-10-05');
  });

  it('can start in the previous month or year', () => {
    expect(startOfWeekIso('2026-11-01')).toBe('2026-10-26');
    expect(startOfWeekIso('2027-01-01')).toBe('2026-12-28');
  });
});

describe('isFutureDate', () => {
  const today = new Date(2026, 2, 5, 15, 30);

  it('is true for a day after today', () => {
    expect(isFutureDate(new Date(2026, 2, 6, 0, 0), today)).toBe(true);
  });

  it('is false for today at any time', () => {
    expect(isFutureDate(new Date(2026, 2, 5, 23, 59), today)).toBe(false);
  });

  it('is false for a day before today', () => {
    expect(isFutureDate(new Date(2026, 2, 4), today)).toBe(false);
  });
});

describe('isPastDate', () => {
  const today = new Date(2026, 2, 5, 15, 30);

  it('is true for a day before today', () => {
    expect(isPastDate(new Date(2026, 2, 4, 23, 59), today)).toBe(true);
  });

  it('is false for today at any time', () => {
    expect(isPastDate(new Date(2026, 2, 5, 0, 0), today)).toBe(false);
    expect(isPastDate(new Date(2026, 2, 5, 23, 59), today)).toBe(false);
  });

  it('is false for a future day', () => {
    expect(isPastDate(new Date(2026, 2, 6), today)).toBe(false);
  });
});

describe('isoDateInDays', () => {
  it('adds days to the given date', () => {
    expect(isoDateInDays(3, new Date(2026, 2, 5))).toBe('2026-03-08');
  });

  it('crosses month and year boundaries', () => {
    expect(isoDateInDays(2, new Date(2026, 11, 30))).toBe('2027-01-01');
  });

  it('supports negative days and does not mutate the origin', () => {
    const origin = new Date(2026, 2, 5);

    expect(isoDateInDays(-5, origin)).toBe('2026-02-28');
    expect(origin.getDate()).toBe(5);
  });
});

describe('toIsoDate', () => {
  it('pads month and day with zeros', () => {
    expect(toIsoDate(new Date(2026, 2, 5))).toBe('2026-03-05');
  });

  it('handles the last day of the year', () => {
    expect(toIsoDate(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('uses the local date even close to midnight', () => {
    expect(toIsoDate(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01');
  });
});

describe('fromIsoDate', () => {
  it('builds a local date at midnight', () => {
    const date = fromIsoDate('2026-03-05');

    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 2, 5, 0,
    ]);
  });

  it('round trips with toIsoDate', () => {
    expect(toIsoDate(fromIsoDate('2027-02-28'))).toBe('2027-02-28');
  });
});

describe('toggleDate', () => {
  it('adds a date that is not selected, keeping the list sorted', () => {
    expect(toggleDate(['2026-03-10'], '2026-03-05')).toEqual(['2026-03-05', '2026-03-10']);
  });

  it('removes a date that is already selected', () => {
    expect(toggleDate(['2026-03-05', '2026-03-10'], '2026-03-05')).toEqual(['2026-03-10']);
  });

  it('does not mutate the selection', () => {
    const selected = ['2026-03-05'] as const;

    toggleDate(selected, '2026-03-06');

    expect(selected).toEqual(['2026-03-05']);
  });
});
