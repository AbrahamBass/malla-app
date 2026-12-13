import { Charge } from './charge';
import { Invoice } from './invoice';
import { Subscription } from './subscription';

export abstract class SubscriptionRepository {
  abstract status(): Promise<Subscription>;
  abstract charge(): Promise<Charge>;
  abstract verify(): Promise<Subscription>;
  abstract invoices(): Promise<readonly Invoice[]>;
}
