import { isConfirmed, isLongEnough, MIN_PASSWORD_LENGTH } from './password-rules';

describe('password rules', () => {
  it('requires at least 8 characters', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
  });

  it('accepts a password of exactly the minimum length', () => {
    expect(isLongEnough('12345678')).toBe(true);
  });

  it('rejects a password one character short', () => {
    expect(isLongEnough('1234567')).toBe(false);
  });

  it('rejects an empty password', () => {
    expect(isLongEnough('')).toBe(false);
  });

  it('accepts a confirmation equal to the password', () => {
    expect(isConfirmed('Secreto-2026', 'Secreto-2026')).toBe(true);
  });

  it('rejects a confirmation that differs in case', () => {
    expect(isConfirmed('Secreto-2026', 'secreto-2026')).toBe(false);
  });

  it('rejects a confirmation that differs by one character', () => {
    expect(isConfirmed('Secreto-2026', 'Secreto-2027')).toBe(false);
  });
});
