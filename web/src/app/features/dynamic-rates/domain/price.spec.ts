import { isValidPricePerHour } from './price';

describe('isValidPricePerHour', () => {
  it.each([1, 80000])('accepts %s', (value) => {
    expect(isValidPricePerHour(value)).toBe(true);
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects %s', (value) => {
    expect(isValidPricePerHour(value)).toBe(false);
  });

  it('rejects an empty value', () => {
    expect(isValidPricePerHour(null)).toBe(false);
  });
});
