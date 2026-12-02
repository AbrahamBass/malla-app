import { CashMovement } from './cash-movement';
import { movementSequence } from './movement-id';

export function compareMovements(a: CashMovement, b: CashMovement): number {
  return b.date.localeCompare(a.date) || movementSequence(b.id) - movementSequence(a.id);
}
