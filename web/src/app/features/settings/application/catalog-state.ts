import { signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { CatalogRepository } from '../domain/catalog-repository';

export abstract class CatalogState<Item extends { readonly id: string }, Draft> {
  private readonly list = signal<readonly Item[]>([]);
  private readonly failureCode = signal<string | null>(null);
  private readonly saving = signal(false);
  private readonly loading = signal(false);

  readonly items = this.list.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  protected constructor(private readonly repository: CatalogRepository<Item, Draft>) {}

  async load(): Promise<boolean> {
    this.loading.set(true);
    const isLoaded = await this.attempt(async () => this.list.set(await this.repository.list()));
    this.loading.set(false);
    return isLoaded;
  }

  add(draft: Draft): Promise<boolean> {
    return this.attempt(async () => {
      const created = await this.repository.create(draft);
      this.list.update((items) => [...items, created]);
    });
  }

  remove(id: string): Promise<boolean> {
    return this.attempt(async () => {
      await this.repository.remove(id);
      this.list.update((items) => items.filter((item) => item.id !== id));
    });
  }

  private async attempt(change: () => Promise<void>): Promise<boolean> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await change();
      return true;
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
