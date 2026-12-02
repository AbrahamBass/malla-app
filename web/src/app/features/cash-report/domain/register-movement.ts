import { fromIsoDate, IsoDate, isFutureDate } from '../../../shared/domain/iso-date';
import { ActiveMovement, CashMovement } from './cash-movement';
import { InvalidMovementError } from './invalid-movement-error';
import { isCategoryAllowed, MovementCategory } from './movement-category';
import { isValidAmount, isValidConcept } from './movement-rules';
import { MovementType } from './movement-type';
import { PaymentMethod } from './payment-method';

export interface NewMovementRequest {
  readonly date: IsoDate;
  readonly concept: string;
  readonly type: MovementType;
  readonly category: MovementCategory;
  readonly method: PaymentMethod;
  readonly amount: number | null;
}

export function registerMovement(
  list: readonly CashMovement[],
  request: NewMovementRequest,
  today: Date,
  id: string,
): CashMovement[] {
  const { amount } = request;
  if (!isValidConcept(request.concept)) {
    throw new InvalidMovementError('concept');
  }
  if (!isValidAmount(amount)) {
    throw new InvalidMovementError('amount');
  }
  if (!isCategoryAllowed(request.type, request.category)) {
    throw new InvalidMovementError('category');
  }
  if (isFutureDate(fromIsoDate(request.date), today)) {
    throw new InvalidMovementError('date');
  }
  const movement: ActiveMovement = {
    id,
    date: request.date,
    concept: request.concept.trim(),
    type: request.type,
    category: request.category,
    method: request.method,
    amount,
    source: 'manual',
    status: 'active',
  };
  return [...list, movement];
}
