import { aBookingIncome, aMovement } from '../testing/a-movement';
import { CATEGORY_LABELS, METHOD_LABELS, SOURCE_LABELS, TYPE_LABELS } from './cash-labels';
import { formatMovementAmount, formatSigned } from './movement-format';

describe('formatSigned', () => {
  it('shows positive values as plain prices', () => {
    expect(formatSigned(95000)).toBe('$ 95.000');
  });

  it('shows negative values with a minus sign', () => {
    expect(formatSigned(-370000)).toBe('− $ 370.000');
  });

  it('shows zero without a sign', () => {
    expect(formatSigned(0)).toBe('$ 0');
  });
});

describe('formatMovementAmount', () => {
  it('prefixes incomes with a plus sign', () => {
    expect(formatMovementAmount(aBookingIncome({ amount: 80000 }))).toBe('+ $ 80.000');
  });

  it('prefixes expenses with a minus sign', () => {
    expect(formatMovementAmount(aMovement({ amount: 25000 }))).toBe('− $ 25.000');
  });
});

describe('labels', () => {
  it('names the movement types', () => {
    expect(TYPE_LABELS).toEqual({ income: 'Ingreso', expense: 'Egreso' });
  });

  it('names the payment methods', () => {
    expect(METHOD_LABELS).toEqual({
      cash: 'Efectivo',
      card_terminal: 'Datáfono',
      transfer: 'Transferencia',
      other: 'Otro',
    });
  });

  it('names every category', () => {
    expect(Object.keys(CATEGORY_LABELS)).toHaveLength(10);
    expect(CATEGORY_LABELS.supplies).toBe('Insumos');
  });

  it('names the class category', () => {
    expect(CATEGORY_LABELS.class).toBe('Clases');
  });

  it('names the sources', () => {
    expect(SOURCE_LABELS).toEqual({ manual: 'Manual', booking: 'Reserva' });
  });
});
