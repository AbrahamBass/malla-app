import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Business } from '../domain/business';
import {
  BusinessFilter,
  filterBusinesses,
  NO_FILTER,
  QuickFilter,
} from '../domain/business-filter';
import { BusinessCredentials, NewBusiness } from '../domain/new-business';
import { CreateBusiness } from './create-business';
import { ListBusinesses } from './list-businesses';

@Injectable()
export class BusinessesState {
  private readonly listBusinesses = inject(ListBusinesses);
  private readonly createBusiness = inject(CreateBusiness);
  private readonly list = signal<readonly Business[]>([]);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly filterState = signal<BusinessFilter>(NO_FILTER);
  private readonly newCredentials = signal<BusinessCredentials | null>(null);
  private readonly creating = signal(false);
  private readonly failureCode = signal<string | null>(null);

  readonly items = this.list.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();
  readonly filter = this.filterState.asReadonly();
  readonly credentials = this.newCredentials.asReadonly();
  readonly isCreating = this.creating.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly filtered = computed(() => filterBusinesses(this.list(), this.filterState()));

  async load(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      this.list.set(await this.listBusinesses.execute());
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  search(text: string): void {
    this.filterState.update((filter) => ({ ...filter, search: text }));
  }

  filterBy(quick: QuickFilter): void {
    this.filterState.update((filter) => ({ ...filter, quick }));
  }

  async create(business: NewBusiness): Promise<boolean> {
    this.creating.set(true);
    this.failureCode.set(null);
    try {
      this.newCredentials.set(await this.createBusiness.execute(business));
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.creating.set(false);
    }
    await this.load();
    return true;
  }

  dismissCredentials(): void {
    this.newCredentials.set(null);
  }

  clearFailure(): void {
    this.failureCode.set(null);
  }
}
