import { inject, Injectable } from '@angular/core';
import { Invoice } from '../domain/invoice';
import { SubscriptionRepository } from '../domain/subscription-repository';

@Injectable({ providedIn: 'root' })
export class LoadInvoices {
  private readonly repository = inject(SubscriptionRepository);

  execute(): Promise<readonly Invoice[]> {
    return this.repository.invoices();
  }
}
