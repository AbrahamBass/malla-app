import { aBookingIncome, aMovement } from '../testing/a-movement';
import { EMPTY_FILTER, filterMovements } from './movement-filter';

const water = aMovement({ id: 'movement-1', date: '2026-10-01', concept: 'Bolsas de agua' });
const payroll = aMovement({
  id: 'movement-2',
  date: '2026-10-05',
  concept: 'Pago a Andrés Rojas',
  category: 'payroll',
  method: 'transfer',
  amount: 450000,
});
const sale = aMovement({
  id: 'movement-3',
  date: '2026-10-08',
  concept: 'Venta de bebidas',
  type: 'income',
  category: 'sales',
});
const booking = aBookingIncome({ id: 'movement-4', date: '2026-10-08' });
const all = [water, payroll, sale, booking];

describe('filterMovements', () => {
  it('keeps everything with the empty filter', () => {
    expect(filterMovements(all, EMPTY_FILTER)).toEqual(all);
  });

  it('filters by an inclusive date range', () => {
    const result = filterMovements(all, { ...EMPTY_FILTER, from: '2026-10-05', to: '2026-10-08' });

    expect(result).toEqual([payroll, sale, booking]);
  });

  it('filters with only a start or only an end date', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, from: '2026-10-08' })).toEqual([sale, booking]);
    expect(filterMovements(all, { ...EMPTY_FILTER, to: '2026-10-01' })).toEqual([water]);
  });

  it('filters by type', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, type: 'income' })).toEqual([sale, booking]);
  });

  it('filters by payment method', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, method: 'transfer' })).toEqual([payroll]);
  });

  it('filters by category', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, category: 'booking' })).toEqual([booking]);
  });

  it('filters by the class category', () => {
    const lesson = aBookingIncome({ id: 'movement-5', category: 'class' });

    expect(filterMovements([...all, lesson], { ...EMPTY_FILTER, category: 'class' })).toEqual([
      lesson,
    ]);
  });

  it('searches the concept ignoring case', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, search: 'BOLSAS' })).toEqual([water]);
  });

  it('searches the concept ignoring accents', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, search: 'andres' })).toEqual([payroll]);
    expect(filterMovements(all, { ...EMPTY_FILTER, search: 'Andrés' })).toEqual([payroll]);
  });

  it('ignores blank search text', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, search: '   ' })).toEqual(all);
  });

  it('combines every criterion', () => {
    const result = filterMovements(all, {
      from: '2026-10-05',
      to: '2026-10-08',
      type: 'income',
      method: 'cash',
      category: 'sales',
      search: 'venta',
    });

    expect(result).toEqual([sale]);
  });

  it('returns nothing when no movement matches', () => {
    expect(filterMovements(all, { ...EMPTY_FILTER, search: 'xyz' })).toEqual([]);
  });
});
