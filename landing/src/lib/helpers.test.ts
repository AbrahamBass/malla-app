import { describe, expect, it } from 'vitest';
import { escapeJsonForHtml } from './text';
import { buildWhatsAppUrl } from './whatsapp';

describe('text helpers', () => {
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
});
