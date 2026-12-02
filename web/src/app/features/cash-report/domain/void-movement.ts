import { CashMovement } from './cash-movement';
import { MovementNotVoidableError } from './movement-not-voidable-error';

export function voidMovement(
  list: readonly CashMovement[],
  id: string,
  reason: string,
): CashMovement[] {
  const target = list.find((movement) => movement.id === id);
  if (!target) {
    throw new MovementNotVoidableError('not_found');
  }
  if (target.source === 'booking') {
    throw new MovementNotVoidableError('booking_origin');
  }
  if (target.status === 'voided') {
    throw new MovementNotVoidableError('already_voided');
  }
  const voidReason = reason.trim();
  if (voidReason.length === 0) {
    throw new MovementNotVoidableError('missing_reason');
  }
  return list.map((movement) =>
    movement.id === id ? { ...target, status: 'voided', voidReason } : movement,
  );
}
