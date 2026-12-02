import { describeMonth, describeVisibleRange } from './calendar-format';

describe('describeVisibleRange', () => {
  const week = [
    '2026-10-05',
    '2026-10-06',
    '2026-10-07',
    '2026-10-08',
    '2026-10-09',
    '2026-10-10',
    '2026-10-11',
  ] as const;

  it('shows the first and last day of the week with the year', () => {
    expect(describeVisibleRange('week', week)).toBe('5 oct – 11 oct 2026');
  });

  it('shows weeks that cross a month', () => {
    const crossing = ['2026-10-26', '2026-11-01'] as const;

    expect(describeVisibleRange('week', crossing)).toBe('26 oct – 1 nov 2026');
  });

  it('shows the full date of the day starting with a capital letter', () => {
    expect(describeVisibleRange('day', ['2026-10-08'])).toBe('Jueves, 8 de octubre de 2026');
  });
});

describe('describeMonth', () => {
  it('shows the capitalized month and year', () => {
    expect(describeMonth(new Date(2026, 9, 15))).toBe('Octubre de 2026');
  });
});
