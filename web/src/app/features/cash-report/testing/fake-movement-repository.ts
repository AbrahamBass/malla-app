import { CashMovement } from '../domain/cash-movement';
import { nextMovementId } from '../domain/movement-id';
import { MovementPage, MovementQuery, pageOf } from '../domain/movement-page';
import { MovementRepository } from '../domain/movement-repository';
import { NewMovementRequest, registerMovement } from '../domain/register-movement';
import { voidMovement } from '../domain/void-movement';

export class FakeMovementRepository extends MovementRepository {
  constructor(private movements: readonly CashMovement[] = []) {
    super();
  }

  async list(query: MovementQuery): Promise<MovementPage> {
    return pageOf(this.movements, query);
  }

  async register(request: NewMovementRequest): Promise<void> {
    const id = nextMovementId(this.movements.map((movement) => movement.id));
    this.movements = registerMovement(this.movements, request, new Date(), id);
  }

  async void(id: string, reason: string): Promise<void> {
    this.movements = voidMovement(this.movements, id, reason);
  }
}
