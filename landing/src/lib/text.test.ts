import { describe, expect, it } from 'vitest';
import {
  humanizeSlug,
  isMapsUrl,
  isValidSlug,
  isWhatsAppUrl,
  normalizeText,
  parsePositiveInt,
  pluralize,
  slugify,
  truncate,
} from './text';

describe('text helpers', () => {
  it('normalises accents and case', () => {
    expect(normalizeText('  Pádel Bogotá ')).toBe('padel bogota');
    expect(normalizeText('ÑANDÚ')).toBe('nandu');
  });

  it('slugifies', () => {
    expect(slugify('Medellín / El Poblado!')).toBe('medellin-el-poblado');
    expect(slugify('---')).toBe('');
  });

  it('validates slugs', () => {
    expect(isValidSlug('arena-chapinero')).toBe(true);
    expect(isValidSlug('Arena')).toBe(false);
    expect(isValidSlug('a--b')).toBe(false);
    expect(isValidSlug('../x')).toBe(false);
    expect(isValidSlug('')).toBe(false);
    expect(isValidSlug('a'.repeat(81))).toBe(false);
  });

  it('humanises slugs', () => {
    expect(humanizeSlug('cancha-del-sur')).toBe('Cancha del sur');
    expect(humanizeSlug('')).toBe('');
  });

  it('parses positive integers with a fallback', () => {
    expect(parsePositiveInt('3', 1)).toBe(3);
    expect(parsePositiveInt('0', 1)).toBe(1);
    expect(parsePositiveInt('-1', 1)).toBe(1);
    expect(parsePositiveInt('1.5', 1)).toBe(1);
    expect(parsePositiveInt(null, 7)).toBe(7);
  });

  it('truncates on whitespace-collapsed text', () => {
    expect(truncate('a  b\n c', 10)).toBe('a b c');
    expect(truncate('abcdefghij', 5)).toBe('abcd…');
  });

  it('pluralises', () => {
    expect(pluralize(1, 'cancha', 'canchas')).toBe('1 cancha');
    expect(pluralize(0, 'cancha', 'canchas')).toBe('0 canchas');
  });
});

describe('external url guards', () => {
  it('accepts only https WhatsApp links', () => {
    expect(isWhatsAppUrl('https://wa.me/573001112233?text=Hola')).toBe(true);
    expect(isWhatsAppUrl('http://wa.me/573001112233')).toBe(false);
    expect(isWhatsAppUrl('javascript:alert(1)')).toBe(false);
    expect(isWhatsAppUrl('https://evil.example/wa.me')).toBe(false);
  });

  it('accepts only https Google Maps links', () => {
    expect(isMapsUrl('https://www.google.com/maps/search/?api=1&query=x')).toBe(true);
    expect(isMapsUrl('https://maps.app.goo.gl/abc')).toBe(true);
    expect(isMapsUrl('https://notgoogle.com/maps')).toBe(false);
    expect(isMapsUrl('data:text/html,x')).toBe(false);
  });
});
