import { ActiveMovement, VoidedMovement } from '../domain/cash-movement';

export function aMovement(changes: Partial<ActiveMovement> = {}): ActiveMovement {
  return {
    id: 'movement-1',
    date: '2026-10-08',
    concept: 'Bolsas de agua',
    type: 'expense',
    category: 'supplies',
    method: 'cash',
    amount: 25000,
    source: 'manual',
    status: 'active',
    ...changes,
  };
}

export function aVoidedMovement(
  changes: Partial<Omit<VoidedMovement, 'status'>> = {},
): VoidedMovement {
  const { id, date, concept, type, category, method, amount, source } = aMovement();
  return {
    id,
    date,
    concept,
    type,
    category,
    method,
    amount,
    source,
    status: 'voided',
    voidReason: 'Registrado por error',
    ...changes,
  };
}

export function aBookingIncome(changes: Partial<ActiveMovement> = {}): ActiveMovement {
  return aMovement({
    id: 'movement-2',
    concept: 'Reserva Cancha 1 · Carlos Ruiz (pago total)',
    type: 'income',
    category: 'booking',
    method: 'card_terminal',
    amount: 80000,
    source: 'booking',
    ...changes,
  });
}
