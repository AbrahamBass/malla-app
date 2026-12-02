import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { isoDateInDays, toIsoDate } from '../../../shared/domain/iso-date';
import { summarize } from '../domain/cash-summary';
import { CashMovement } from '../domain/cash-movement';
import { nextMovementId } from '../domain/movement-id';
import { MovementRepository } from '../domain/movement-repository';
import { compareMovements } from '../domain/movement-order';
import { EMPTY_FILTER, filterMovements, MovementFilter } from '../domain/movement-filter';
import { NewMovementRequest, registerMovement } from '../domain/register-movement';
import { voidMovement } from '../domain/void-movement';
import { INITIAL_MOVEMENTS } from './initial-movements';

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
  private readonly repository = inject(MovementRepository);
  private readonly failureCode = signal<string | null>(null);
  private isLoaded = false;
  private readonly movementsState = signal<readonly CashMovement[]>(inject(INITIAL_MOVEMENTS));
  private readonly filterState = signal<MovementFilter>(defaultFilter());
  private readonly voidingState = signal<CashMovement | null>(null);

  readonly movements = this.movementsState.asReadonly();
  readonly filter = this.filterState.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly voiding = this.voidingState.asReadonly();

  readonly filtered = computed(() =>
    filterMovements(this.movements(), this.filter()).sort(compareMovements),
  );
  readonly summary = computed(() => summarize(this.filtered()));

  async load(): Promise<void> {
    this.isLoaded = true;
    const { from, to } = this.filter();
    try {
      const movements = await this.repository.list({ from, to });
      if (from === this.filter().from && to === this.filter().to) {
        this.movementsState.set(movements);
      }
    } catch (error) {
      this.fail(error);
    }
  }

  register(request: NewMovementRequest): void {
    this.movementsState.update((movements) =>
      registerMovement(
        movements,
        request,
        new Date(),
        nextMovementId(movements.map((movement) => movement.id)),
      ),
    );
    void this.confirm(() => this.repository.register(request));
  }

  void(id: string, reason: string): void {
    this.movementsState.update((movements) => voidMovement(movements, id, reason));
    this.voidingState.set(null);
    void this.confirm(() => this.repository.void(id, reason));
  }

  updateFilter(changes: Partial<MovementFilter>): void {
    this.filterState.update((filter) => ({ ...filter, ...changes }));
    if ('from' in changes || 'to' in changes) {
      this.reloadIfLoaded();
    }
  }

  clearFilter(): void {
    this.filterState.set(EMPTY_FILTER);
    this.reloadIfLoaded();
  }

  startVoiding(movement: CashMovement): void {
    this.voidingState.set(movement);
  }

  cancelVoiding(): void {
    this.voidingState.set(null);
  }

  private reloadIfLoaded(): void {
    if (this.isLoaded) {
      void this.load();
    }
  }

  private async confirm(change: () => Promise<void>): Promise<void> {
    this.failureCode.set(null);
    try {
      await change();
      this.reloadIfLoaded();
    } catch (error) {
      this.reloadIfLoaded();
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
  }
}
