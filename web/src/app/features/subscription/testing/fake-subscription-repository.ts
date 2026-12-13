import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Charge } from '../domain/charge';
import { Invoice } from '../domain/invoice';
import { Subscription } from '../domain/subscription';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aCharge, aSubscription } from './a-subscription';

export class FakeSubscriptionRepository extends SubscriptionRepository {
  subscription: Subscription = aSubscription();
  paidSubscription: Subscription | null = null;
  chargeToIssue: Charge = aCharge();
  invoiceList: readonly Invoice[] = [];
  isDown = false;
  invoicesAreDown = false;
  rejection: string | null = null;
  statusCalls = 0;
  chargeCalls = 0;
  verifyCalls = 0;
  invoiceCalls = 0;

  async status(): Promise<Subscription> {
    this.statusCalls += 1;
    this.ensureUp();
    return this.subscription;
  }

  async charge(): Promise<Charge> {
    this.chargeCalls += 1;
    this.ensureUp();
    this.ensureAccepted();
    return this.chargeToIssue;
  }

  async verify(): Promise<Subscription> {
    this.verifyCalls += 1;
    this.ensureUp();
    this.ensureAccepted();
    if (this.paidSubscription) {
      this.subscription = this.paidSubscription;
    }
    return this.subscription;
  }

  async invoices(): Promise<readonly Invoice[]> {
    this.invoiceCalls += 1;
    this.ensureUp();
    if (this.invoicesAreDown) {
      throw new Error('invoices down');
    }
    return this.invoiceList;
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
