import { formatMoney } from './format-money';

describe('formatMoney', () => {
  it('writes the monthly price with a peso sign and dot separators', () => {
    expect(formatMoney(129900)).toBe('$129.900');
  });

  it('separates the millions', () => {
    expect(formatMoney(1250000)).toBe('$1.250.000');
  });

  it('writes zero', () => {
    expect(formatMoney(0)).toBe('$0');
  });

  it('rounds away the cents', () => {
    expect(formatMoney(129900.4)).toBe('$129.900');
  });
});
