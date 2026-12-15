import {
  EXPENSE_CATEGORIES,
  isCategoryAllowed,
  MANUAL_CATEGORIES_BY_TYPE,
  MOVEMENT_CATEGORIES,
} from './movement-category';

describe('isCategoryAllowed', () => {
  it('allows the manual income categories for incomes', () => {
    expect(isCategoryAllowed('income', 'sales')).toBe(true);
    expect(isCategoryAllowed('income', 'other_income')).toBe(true);
  });

  it('allows every expense category for expenses', () => {
    expect(EXPENSE_CATEGORIES.every((category) => isCategoryAllowed('expense', category))).toBe(
      true,
    );
  });

  it('does not allow an expense category for an income and the other way around', () => {
    expect(isCategoryAllowed('income', 'payroll')).toBe(false);
    expect(isCategoryAllowed('expense', 'sales')).toBe(false);
  });

  it('reserves the booking category for automatic movements', () => {
    expect(isCategoryAllowed('income', 'booking')).toBe(false);
    expect(isCategoryAllowed('expense', 'booking')).toBe(false);
  });

  it('reserves the class category for automatic movements', () => {
    expect(isCategoryAllowed('income', 'class')).toBe(false);
    expect(isCategoryAllowed('expense', 'class')).toBe(false);
  });
});

describe('category lists', () => {
  it('contains every category once', () => {
    expect(new Set(MOVEMENT_CATEGORIES).size).toBe(MOVEMENT_CATEGORIES.length);
  });

  it('includes the class category once', () => {
    expect(MOVEMENT_CATEGORIES.filter((category) => category === 'class')).toHaveLength(1);
  });

  it('offers manual categories that exist', () => {
    const manual = [...MANUAL_CATEGORIES_BY_TYPE.income, ...MANUAL_CATEGORIES_BY_TYPE.expense];

    expect(manual.every((category) => MOVEMENT_CATEGORIES.includes(category))).toBe(true);
  });
});
