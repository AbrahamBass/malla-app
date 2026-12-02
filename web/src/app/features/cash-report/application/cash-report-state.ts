import { computed, inject, Injectable, signal } from '@angular/core';
import { isoDateInDays, toIsoDate } from '../../../shared/domain/iso-date';
import { summarize } from '../domain/cash-summary';
import { CashMovement } from '../domain/cash-movement';
import { nextMovementId } from '../domain/movement-id';
import { compareMovements } from '../domain/movement-order';
import { EMPTY_FILTER, filterMovements, MovementFilter } from '../domain/movement-filter';
import { NewMovementRequest, registerMovement } from '../domain/register-movement';
import { voidMovement } from '../domain/void-movement';
import { INITIAL_MOVEMENTS } from './sample-data';

const DEFAULT_PERIOD_DAYS = 30;

function defaultFilter(): MovementFilter {
  return {
    ...EMPTY_FILTER,
    from: isoDateInDays(-DEFAULT_PERIOD_DAYS),
    to: toIsoDate(new Date()),
  };
}

@Injectable()
export class CashReportState {
  private readonly movementsState = signal<readonly CashMovement[]>(inject(INITIAL_MOVEMENTS));
  private readonly filterState = signal<MovementFilter>(defaultFilter());
  private readonly voidingState = signal<CashMovement | null>(null);

  readonly movements = this.movementsState.asReadonly();
  readonly filter = this.filterState.asReadonly();
  readonly voiding = this.voidingState.asReadonly();

  readonly filtered = computed(() =>
    filterMovements(this.movements(), this.filter()).sort(compareMovements),
  );
  readonly summary = computed(() => summarize(this.filtered()));

  register(request: NewMovementRequest): void {
    this.movementsState.update((movements) =>
      registerMovement(
        movements,
        request,
        new Date(),
        nextMovementId(movements.map((movement) => movement.id)),
      ),
    );
  }

  void(id: string, reason: string): void {
    this.movementsState.update((movements) => voidMovement(movements, id, reason));
    this.voidingState.set(null);
  }

  updateFilter(changes: Partial<MovementFilter>): void {
    this.filterState.update((filter) => ({ ...filter, ...changes }));
  }

  clearFilter(): void {
    this.filterState.set(EMPTY_FILTER);
  }

  startVoiding(movement: CashMovement): void {
    this.voidingState.set(movement);
  }

  cancelVoiding(): void {
    this.voidingState.set(null);
  }
}
