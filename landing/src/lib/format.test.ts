import { describe, expect, it } from 'vitest';
import {
  buildHoursRows,
  buildOpeningHoursSpecification,
  formatPrice,
  formatPriceFrom,
  formatPricePerHour,
  formatTime,
  priceRange,
} from './format';
import { buildSrcset } from './media';

describe('prices', () => {
  it('formats Colombian pesos with dots', () => {
    expect(formatPrice(0)).toBe('$0');
    expect(formatPrice(900)).toBe('$900');
    expect(formatPrice(60000)).toBe('$60.000');
    expect(formatPrice(1234567.4)).toBe('$1.234.567');
    expect(formatPricePerHour(90000)).toBe('$90.000 / hora');
  });

  it('shows a fallback when there is no price', () => {
    expect(formatPriceFrom(null)).toBe('Consulta el precio');
    expect(formatPriceFrom(55000)).toBe('Desde $55.000/h');
  });

  it('computes the range ignoring invalid prices', () => {
    expect(priceRange([])).toBeNull();
    expect(priceRange([0, -1])).toBeNull();
    expect(priceRange([120000, 90000, 150000])).toEqual({ min: 90000, max: 150000 });
  });
});

describe('hours', () => {
  it('formats 12 hour times', () => {
    expect(formatTime('06:00')).toBe('6:00 a. m.');
    expect(formatTime('12:00')).toBe('12:00 p. m.');
    expect(formatTime('23:30')).toBe('11:30 p. m.');
    expect(formatTime('00:00')).toBe('12:00 a. m.');
    expect(formatTime('07:05:00')).toBe('7:05 a. m.');
    expect(formatTime('???')).toBe('???');
  });

  it('always builds seven rows, Monday first, with closed days', () => {
    const rows = buildHoursRows([
      { weekday: 'saturday', opensAt: '07:00', closesAt: '20:00' },
      { weekday: 'monday', opensAt: '06:00', closesAt: '23:00' },
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ]);
    expect(rows[0]?.range).toBe('6:00 a. m. – 11:00 p. m.');
    expect(rows[1]?.range).toBeNull();
    expect(rows[5]?.range).toBe('7:00 a. m. – 8:00 p. m.');
  });

  it('builds schema.org opening hours', () => {
    expect(buildOpeningHoursSpecification([{ weekday: 'sunday', opensAt: '08:00:00', closesAt: '18:00:00' }])).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '08:00', closes: '18:00' },
    ]);
  });
});

describe('media', () => {
  it('builds a srcset for covers and photos', () => {
    expect(buildSrcset({ url400: 'a', url800: 'b' })).toBe('a 400w, b 800w');
    expect(buildSrcset({ url400: 'a', url800: 'b', url1600: 'c' })).toBe('a 400w, b 800w, c 1600w');
  });
});
