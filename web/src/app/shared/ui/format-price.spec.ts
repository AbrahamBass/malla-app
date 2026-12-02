import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('prefixes the amount with a dollar sign and groups thousands with dots', () => {
    expect(formatPrice(90000)).toBe('$ 90.000');
    expect(formatPrice(1250000)).toBe('$ 1.250.000');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('$ 0');
  });
});
