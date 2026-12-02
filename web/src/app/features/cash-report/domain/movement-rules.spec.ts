import { isValidAmount, isValidConcept, MAX_AMOUNT, MAX_CONCEPT_LENGTH } from './movement-rules';

describe('isValidConcept', () => {
  it('accepts a normal concept', () => {
    expect(isValidConcept('Bolsas de agua')).toBe(true);
  });

  it('rejects an empty or blank concept', () => {
    expect(isValidConcept('')).toBe(false);
    expect(isValidConcept('   ')).toBe(false);
  });

  it('accepts the longest allowed concept and rejects a longer one', () => {
    expect(isValidConcept('a'.repeat(MAX_CONCEPT_LENGTH))).toBe(true);
    expect(isValidConcept('a'.repeat(MAX_CONCEPT_LENGTH + 1))).toBe(false);
  });

  it('measures the concept without the surrounding spaces', () => {
    expect(isValidConcept(` ${'a'.repeat(MAX_CONCEPT_LENGTH)} `)).toBe(true);
  });
});

describe('isValidAmount', () => {
  it.each([1, 25000, MAX_AMOUNT])('accepts %s', (amount) => {
    expect(isValidAmount(amount)).toBe(true);
  });

  it.each([0, -5, 1.5, Number.NaN, MAX_AMOUNT + 1])('rejects %s', (amount) => {
    expect(isValidAmount(amount)).toBe(false);
  });

  it('rejects an empty amount', () => {
    expect(isValidAmount(null)).toBe(false);
  });
});
