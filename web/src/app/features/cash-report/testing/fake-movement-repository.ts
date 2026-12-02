import { CashMovement } from '../domain/cash-movement';
import { filterMovements, EMPTY_FILTER } from '../domain/movement-filter';
import { nextMovementId } from '../domain/movement-id';
import { MovementPeriod, MovementRepository } from '../domain/movement-repository';
import { NewMovementRequest, registerMovement } from '../domain/register-movement';
import { voidMovement } from '../domain/void-movement';

export class FakeMovementRepository extends MovementRepository {
  constructor(private movements: readonly CashMovement[] = []) {
    super();
  }

  async list(period: MovementPeriod): Promise<readonly CashMovement[]> {
    return filterMovements(this.movements, { ...EMPTY_FILTER, ...period });
  }

  async register(request: NewMovementRequest): Promise<void> {
    const id = nextMovementId(this.movements.map((movement) => movement.id));
    this.movements = registerMovement(this.movements, request, new Date(), id);
  }

  async void(id: string, reason: string): Promise<void> {
    this.movements = voidMovement(this.movements, id, reason);
  }
}
