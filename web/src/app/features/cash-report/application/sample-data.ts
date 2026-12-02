import { InjectionToken } from '@angular/core';
import { isoDateInDays } from '../../../shared/domain/iso-date';
import { CashMovement } from '../domain/cash-movement';
import { MovementCategory } from '../domain/movement-category';
import { createMovementId } from '../domain/movement-id';
import { MovementType } from '../domain/movement-type';
import { PaymentMethod } from '../domain/payment-method';

interface SampleMovement {
  readonly daysAgo: number;
  readonly concept: string;
  readonly type: MovementType;
  readonly category: MovementCategory;
  readonly method: PaymentMethod;
  readonly amount: number;
  readonly source?: 'booking';
  readonly voidReason?: string;
}

const booking = (
  daysAgo: number,
  concept: string,
  method: PaymentMethod,
  amount: number,
): SampleMovement => ({
  daysAgo,
  concept,
  type: 'income',
  category: 'booking',
  method,
  amount,
  source: 'booking',
});

const SAMPLE_MOVEMENTS: readonly SampleMovement[] = [
  booking(1, 'Reserva Cancha 1 · Carlos Ruiz (pago total)', 'card_terminal', 80000),
  booking(1, 'Reserva Pádel A · Paula Rincón (pago total)', 'cash', 90000),
  booking(2, 'Reserva Pádel A · Ana Torres (anticipo 50%)', 'transfer', 45000),
  booking(2, 'Reserva Cancha 1 · Mateo Díaz (pago total)', 'card_terminal', 180000),
  booking(3, 'Reserva Cancha 2 · Los Halcones (pago total)', 'cash', 90000),
  booking(4, 'Reserva Cancha 2 · Valentina Ríos (pago total)', 'transfer', 200000),
  booking(5, 'Reserva Tenis 1 · Sofía Peña (pago total)', 'transfer', 50000),
  booking(6, 'Reserva Cancha 1 · Luis Herrera (pago total)', 'cash', 80000),
  booking(8, 'Reserva Cancha 1 · Diana León (anticipo 50%)', 'card_terminal', 40000),
  booking(9, 'Reserva Tenis 1 · Pablo Gil (anticipo 50%)', 'transfer', 25000),
  booking(11, 'Reserva Cancha 2 · Marta Salcedo (pago total)', 'card_terminal', 90000),
  booking(12, 'Reserva Cancha 2 · Torneo Infantil (pago total)', 'transfer', 160000),
  booking(14, 'Reserva Cancha 1 · Andrés Lugo (pago total)', 'card_terminal', 80000),
  booking(16, 'Reserva Pádel A · Club Pádel Norte (pago total)', 'transfer', 120000),
  booking(18, 'Reserva Cancha 2 · Nicolás Vega (pago total)', 'cash', 80000),
  booking(22, 'Reserva Cancha 1 · Camilo Ortiz (pago total)', 'transfer', 100000),
  {
    daysAgo: 0,
    concept: 'Venta de bebidas del día',
    type: 'income',
    category: 'sales',
    method: 'cash',
    amount: 65000,
  },
  {
    daysAgo: 4,
    concept: 'Alquiler de petos y balones',
    type: 'income',
    category: 'sales',
    method: 'cash',
    amount: 30000,
  },
  {
    daysAgo: 0,
    concept: 'Bolsas de agua',
    type: 'expense',
    category: 'supplies',
    method: 'cash',
    amount: 25000,
  },
  {
    daysAgo: 2,
    concept: 'Pago a Laura Gómez (recepción)',
    type: 'expense',
    category: 'payroll',
    method: 'transfer',
    amount: 450000,
  },
  {
    daysAgo: 6,
    concept: 'Recibo de energía',
    type: 'expense',
    category: 'utilities',
    method: 'transfer',
    amount: 220000,
  },
  {
    daysAgo: 7,
    concept: 'Reparación de la malla de la cancha 2',
    type: 'expense',
    category: 'maintenance',
    method: 'cash',
    amount: 120000,
  },
  {
    daysAgo: 10,
    concept: 'Arriendo del local',
    type: 'expense',
    category: 'rent',
    method: 'transfer',
    amount: 400000,
  },
  {
    daysAgo: 15,
    concept: 'Pago a Andrés Rojas (mantenimiento)',
    type: 'expense',
    category: 'payroll',
    method: 'cash',
    amount: 200000,
  },
  {
    daysAgo: 20,
    concept: 'Compra de balones',
    type: 'expense',
    category: 'supplies',
    method: 'card_terminal',
    amount: 95000,
  },
  {
    daysAgo: 3,
    concept: 'Compra de hielo',
    type: 'expense',
    category: 'supplies',
    method: 'cash',
    amount: 18000,
    voidReason: 'Registrado dos veces por error',
  },
  {
    daysAgo: 25,
    concept: 'Arreglo de iluminación',
    type: 'expense',
    category: 'maintenance',
    method: 'other',
    amount: 85000,
    voidReason: 'El proveedor devolvió el pago',
  },
];

export function createSampleMovements(today: Date = new Date()): readonly CashMovement[] {
  return SAMPLE_MOVEMENTS.map(({ daysAgo, source, voidReason, ...movement }, index) => {
    const base = {
      ...movement,
      id: createMovementId(index + 1),
      date: isoDateInDays(-daysAgo, today),
      source: source ?? 'manual',
    } as const;
    return voidReason === undefined
      ? { ...base, status: 'active' }
      : { ...base, status: 'voided', voidReason };
  });
}

export const INITIAL_MOVEMENTS = new InjectionToken<readonly CashMovement[]>('INITIAL_MOVEMENTS', {
  factory: () => createSampleMovements(),
});
