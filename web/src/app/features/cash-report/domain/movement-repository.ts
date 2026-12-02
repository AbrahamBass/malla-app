import { CashMovement } from './cash-movement';
import { MovementFilter } from './movement-filter';
import { NewMovementRequest } from './register-movement';

export type MovementPeriod = Pick<MovementFilter, 'from' | 'to'>;

export abstract class MovementRepository {
  abstract list(period: MovementPeriod): Promise<readonly CashMovement[]>;
  abstract register(request: NewMovementRequest): Promise<void>;
  abstract void(id: string, reason: string): Promise<void>;
}
