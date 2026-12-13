import { inject, Injectable, signal } from '@angular/core';
import { Invoice } from '../domain/invoice';
import { LoadInvoices } from './load-invoices';

@Injectable()
export class InvoicesState {
  private readonly loadInvoices = inject(LoadInvoices);
  private readonly list = signal<readonly Invoice[]>([]);
  private readonly loading = signal(false);
  private readonly failed = signal(false);

  readonly items = this.list.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();

  async load(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      this.list.set(await this.loadInvoices.execute());
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
