import { isValidMaxDaysAhead } from './max-days-ahead';

describe('isValidMaxDaysAhead', () => {
  it.each([0, 5, 365])('accepts %s', (value) => {
    expect(isValidMaxDaysAhead(value)).toBe(true);
  });

  it.each([-1, 366, 1.5, Number.NaN])('rejects %s', (value) => {
    expect(isValidMaxDaysAhead(value)).toBe(false);
  });

  it('rejects an empty value', () => {
    expect(isValidMaxDaysAhead(null)).toBe(false);
  });
});
