import { inject, Injectable } from '@angular/core';
import { Subscription } from '../domain/subscription';
import { SubscriptionRepository } from '../domain/subscription-repository';

@Injectable({ providedIn: 'root' })
export class VerifyPayment {
  private readonly repository = inject(SubscriptionRepository);

  execute(): Promise<Subscription> {
    return this.repository.verify();
  }
}
