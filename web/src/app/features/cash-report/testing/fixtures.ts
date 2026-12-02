import { CashMovement } from '../domain/cash-movement';
import { aBookingIncome, aMovement, aVoidedMovement } from './a-movement';

export const bookingIncome = aBookingIncome({ id: 'movement-1', date: '2026-10-07' });
export const waterBags = aMovement({ id: 'movement-2', date: '2026-10-08' });
export const drinksSale = aMovement({
  id: 'movement-3',
  date: '2026-10-08',
  concept: 'Venta de bebidas',
  type: 'income',
  category: 'sales',
  amount: 65000,
});
export const payroll = aMovement({
  id: 'movement-4',
  date: '2026-10-05',
  concept: 'Pago a Laura Gómez',
  category: 'payroll',
  method: 'transfer',
  amount: 450000,
});
export const voidedIce = aVoidedMovement({
  id: 'movement-5',
  date: '2026-10-06',
  concept: 'Compra de hielo',
  amount: 18000,
  voidReason: 'Registrado dos veces',
});
export const oldRent = aMovement({
  id: 'movement-6',
  date: '2026-07-01',
  concept: 'Arriendo de julio',
  category: 'rent',
  method: 'transfer',
  amount: 400000,
});

export const MOVEMENTS: readonly CashMovement[] = [
  bookingIncome,
  waterBags,
  drinksSale,
  payroll,
  voidedIce,
  oldRent,
];
