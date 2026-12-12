import { describe, expect, it } from 'vitest';
import { formatTime, summarizeHours, weekdayIndex } from './hours';
import { buildSrcset } from './media';
import { escapeJsonForHtml, parsePositiveInt, slugify } from './text';
import { buildWhatsAppUrl, centerMapsUrl, centerWhatsAppUrl } from './whatsapp';

describe('text helpers', () => {
  it('builds ascii slugs', () => {
    expect(slugify('Bogotá D.C.')).toBe('bogota-d-c');
    expect(slugify('  Pádel 93  ')).toBe('padel-93');
  });

  it('parses positive integers with fallback', () => {
    expect(parsePositiveInt('3', 1)).toBe(3);
    expect(parsePositiveInt('-2', 1)).toBe(1);
    expect(parsePositiveInt(undefined, 1)).toBe(1);
  });

  it('escapes script terminators in json-ld', () => {
    expect(escapeJsonForHtml({ a: '</script>' })).not.toContain('</script>');
  });
});

describe('whatsapp links', () => {
  it('builds a wa.me link with an encoded message', () => {
    expect(buildWhatsAppUrl('+57 300 000 0000', 'Hola, ¿qué tal?')).toBe(
      'https://wa.me/573000000000?text=Hola%2C%20%C2%BFqu%C3%A9%20tal%3F',
    );
  });

  it('adds the reservation message when the api link has none', () => {
    const url = new URL(
      centerWhatsAppUrl({ name: 'Golazo Arena', whatsapp: '573001112233', whatsappUrl: 'https://wa.me/573001112233' }),
    );
    expect(url.searchParams.get('text')).toBe('Hola, quiero reservar una cancha en Golazo Arena');
  });

  it('keeps the message the api already sent', () => {
    const url = new URL(
      centerWhatsAppUrl({
        name: 'Golazo Arena',
        whatsapp: '573001112233',
        whatsappUrl: 'https://wa.me/573001112233?text=Hola',
      }),
    );
    expect(url.searchParams.get('text')).toBe('Hola');
  });

  it('builds the link from the number when there is no url', () => {
    expect(centerWhatsAppUrl({ name: 'X', whatsapp: '573001112233', whatsappUrl: null })).toContain(
      'https://wa.me/573001112233?text=',
    );
  });

  it('prefers the api maps url and falls back to coordinates or address', () => {
    const base = { name: 'X', address: 'Calle 1', city: 'Cali', latitude: null, longitude: null };
    expect(centerMapsUrl({ ...base, mapsUrl: 'https://maps.example/x' })).toBe('https://maps.example/x');
    expect(centerMapsUrl({ ...base, latitude: 3.4, longitude: -76.5, mapsUrl: null })).toContain('3.4%2C-76.5');
    expect(centerMapsUrl({ ...base, mapsUrl: null })).toContain('Calle%201');
  });
});

describe('hours', () => {
  it('formats times in 12 hour clock', () => {
    expect(formatTime('06:00:00')).toBe('6:00 a. m.');
    expect(formatTime('23:30')).toBe('11:30 p. m.');
    expect(formatTime('12:00:00')).toBe('12:00 p. m.');
    expect(formatTime('00:00:00')).toBe('12:00 a. m.');
  });

  it('groups consecutive days with the same range, week starting on monday', () => {
    const hours = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opensAt: '06:00:00', closesAt: '23:00:00' }));
    hours.push({ weekday: 6, opensAt: '07:00:00', closesAt: '22:00:00' }, { weekday: 0, opensAt: '07:00:00', closesAt: '22:00:00' });
    expect(summarizeHours(hours)).toEqual([
      { days: 'Lun a Vie', range: '6:00 a. m. a 11:00 p. m.' },
      { days: 'Sáb y Dom', range: '7:00 a. m. a 10:00 p. m.' },
    ]);
  });
});

describe('weekday names from the api', () => {
  it('accepts camelCase day names', () => {
    expect(weekdayIndex('monday')).toBe(1);
    expect(weekdayIndex('Sunday')).toBe(0);
    expect(weekdayIndex(6)).toBe(6);
    const hours = [{ weekday: 'saturday', opensAt: '08:00:00', closesAt: '20:00:00' }];
    expect(summarizeHours(hours)).toEqual([{ days: 'Sáb', range: '8:00 a. m. a 8:00 p. m.' }]);
  });
});

describe('srcset', () => {
  it('lists the three widths when urls differ', () => {
    expect(buildSrcset({ url400: 'a', url800: 'b', url1600: 'c' })).toBe('a 400w, b 800w, c 1600w');
  });

  it('skips the srcset when every size is the same file', () => {
    expect(buildSrcset({ url400: 'a', url800: 'a', url1600: 'a' })).toBeUndefined();
  });

  it('supports cover photos without the large size', () => {
    expect(buildSrcset({ url400: 'a', url800: 'b' })).toBe('a 400w, b 800w');
  });
});
