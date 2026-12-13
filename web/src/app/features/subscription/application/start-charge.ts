import { inject, Injectable } from '@angular/core';
import { Charge } from '../domain/charge';
import { SubscriptionRepository } from '../domain/subscription-repository';

@Injectable({ providedIn: 'root' })
export class StartCharge {
  private readonly repository = inject(SubscriptionRepository);

  execute(): Promise<Charge> {
    return this.repository.charge();
  }
}
