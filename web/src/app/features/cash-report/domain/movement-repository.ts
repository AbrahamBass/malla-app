import { MovementPage, MovementQuery } from './movement-page';
import { NewMovementRequest } from './register-movement';

export abstract class MovementRepository {
  abstract list(query: MovementQuery): Promise<MovementPage>;
  abstract register(request: NewMovementRequest): Promise<void>;
  abstract void(id: string, reason: string): Promise<void>;
}
