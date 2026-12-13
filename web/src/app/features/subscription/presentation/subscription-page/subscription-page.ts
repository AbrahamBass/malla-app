import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { Session } from '../../../../core/session/session';
import { formatFullDay } from '../../../../shared/ui/format-date';
import { InvoicesState } from '../../application/invoices-state';
import { PaymentState } from '../../application/payment-state';
import { SubscriptionState } from '../../application/subscription-state';
import { canPayNow, needsSupport } from '../../domain/subscription-rules';
import { InvoicesCard } from '../invoices-card/invoices-card';
import { PaymentCard } from '../payment-card/payment-card';
import { StatusCard } from '../status-card/status-card';
import { describeBlock } from '../subscription-labels';
import { SupportContact } from '../support-contact/support-contact';

@Component({
  selector: 'app-subscription-page',
  imports: [
    NzAlertModule,
    NzButtonModule,
    NzGridModule,
    NzSkeletonModule,
    InvoicesCard,
    PaymentCard,
    StatusCard,
    SupportContact,
  ],
  providers: [PaymentState, InvoicesState],
  templateUrl: './subscription-page.html',
  styleUrl: './subscription-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionPage {
  protected readonly state = inject(SubscriptionState);
  protected readonly payment = inject(PaymentState);
  private readonly invoices = inject(InvoicesState);

  protected readonly isAdmin = inject(Session).isAdmin;
  protected readonly isBlocked = this.state.isBlocked;
  protected readonly canPay = computed(() => {
    const subscription = this.state.subscription();
    return subscription !== null && canPayNow(subscription, this.isAdmin());
  });
  protected readonly needsSupport = computed(() => {
    const subscription = this.state.subscription();
    return subscription !== null && needsSupport(subscription);
  });
  protected readonly blockHeadline = computed(() => {
    const subscription = this.state.subscription();
    return subscription ? describeBlock(subscription) : '';
  });
  protected readonly paidMessage = computed(() => {
    const validUntil = this.state.subscription()?.validUntil;
    const until = validUntil ? ` hasta el ${formatFullDay(validUntil)}` : '';
    return `¡Pago recibido! Tu suscripción está al día${until}.`;
  });

  constructor() {
    effect(() => {
      if (this.payment.outcome() === 'paid') {
        untracked(() => void this.invoices.load());
      }
    });
    void this.open();
  }

  protected reload(): Promise<void> {
    return this.state.refresh();
  }

  private async open(): Promise<void> {
    await this.state.refresh();
    if (this.isAdmin()) {
      await this.invoices.load();
    }
  }
}
