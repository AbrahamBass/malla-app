import { formatMoneyInput, parseMoneyInput } from './money-input';

describe('formatMoneyInput', () => {
  it('groups thousands with a dot', () => {
    expect(formatMoneyInput(1250000)).toBe('1.250.000');
  });
});

describe('parseMoneyInput', () => {
  it('keeps only the digits', () => {
    expect(parseMoneyInput('$ 1.250.000')).toBe(1250000);
  });

  it('is zero when there are no digits', () => {
    expect(parseMoneyInput('abc')).toBe(0);
  });
});
