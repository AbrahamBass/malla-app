import { formatPrice } from '../../../shared/ui/format-price';
import { CashMovement } from '../domain/cash-movement';

const MINUS = '−';
const PLUS = '+';

export function formatSigned(value: number): string {
  return value < 0 ? `${MINUS} ${formatPrice(-value)}` : formatPrice(value);
}

export function formatMovementAmount(movement: CashMovement): string {
  const sign = movement.type === 'income' ? PLUS : MINUS;
  return `${sign} ${formatPrice(movement.amount)}`;
}
