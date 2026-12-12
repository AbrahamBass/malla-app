import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { isoDateInDays, toIsoDate } from '../../../shared/domain/iso-date';
import { CashMovement } from '../domain/cash-movement';
import { nextMovementId } from '../domain/movement-id';
import { MovementRepository } from '../domain/movement-repository';
import { EMPTY_FILTER, MovementFilter } from '../domain/movement-filter';
import { MovementPage, pageOf } from '../domain/movement-page';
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
  private readonly pageState = signal(1);
  private readonly savedPage = signal<MovementPage | null>(null);
  private isLoaded = false;
  private readonly movementsState = signal<readonly CashMovement[]>(inject(INITIAL_MOVEMENTS));
  private readonly filterState = signal<MovementFilter>(defaultFilter());
  private readonly voidingState = signal<CashMovement | null>(null);
  private readonly loading = signal(false);

  readonly movements = this.movementsState.asReadonly();
  readonly filter = this.filterState.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly voiding = this.voidingState.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  readonly page = this.pageState.asReadonly();

  private readonly query = computed(() => ({ filter: this.filter(), page: this.page() }));
  private readonly view = computed(
    () => this.savedPage() ?? pageOf(this.movements(), this.query()),
  );

  readonly filtered = computed(() => this.view().movements);
  readonly total = computed(() => this.view().total);
  readonly summary = computed(() => this.view().summary);

  async load(): Promise<void> {
    this.isLoaded = true;
    this.loading.set(true);
    await this.fetch();
    this.loading.set(false);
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
    this.showFirstPage({ ...this.filter(), ...changes });
  }

  clearFilter(): void {
    this.showFirstPage(EMPTY_FILTER);
  }

  goToPage(page: number): void {
    this.pageState.set(page);
    this.reloadIfLoaded();
  }

  startVoiding(movement: CashMovement): void {
    this.voidingState.set(movement);
  }

  cancelVoiding(): void {
    this.voidingState.set(null);
  }

  private showFirstPage(filter: MovementFilter): void {
    this.filterState.set(filter);
    this.pageState.set(1);
    this.reloadIfLoaded();
  }

  private reloadIfLoaded(): void {
    if (this.isLoaded) {
      void this.fetch();
    }
  }

  private async fetch(): Promise<void> {
    const query = this.query();
    try {
      const page = await this.repository.list(query);
      if (query === this.query()) {
        this.movementsState.set(page.movements);
        this.savedPage.set(page);
      }
    } catch (error) {
      this.fail(error);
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
