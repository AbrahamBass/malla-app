import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import { formatDay, formatDays, formatFullDay, formatMoment } from './format-date';

describe('format date', () => {
  beforeAll(() => registerLocaleData(es));

  it('writes the day and month in Spanish', () => {
    expect(formatDay('2026-01-16T12:00:00Z')).toBe('16 de enero');
  });

  it('writes the full day with the year', () => {
    expect(formatFullDay('2026-02-03T12:00:00Z')).toBe('3 de febrero de 2026');
  });

  it('writes the moment with the time', () => {
    const moment = new Date(2026, 0, 10, 15, 45).toISOString();

    expect(formatMoment(moment)).toMatch(/^10 de enero a las 3:45 p\.\s?m\.$/);
  });

  it('writes one day in the singular', () => {
    expect(formatDays(1)).toBe('1 día');
  });

  it.each([[0], [2], [15]])('writes %i days in the plural', (count) => {
    expect(formatDays(count)).toBe(`${count} días`);
  });
});
