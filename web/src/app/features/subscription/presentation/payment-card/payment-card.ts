import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { formatDay, formatMoment } from '../../../../shared/ui/format-date';
import { PaymentState } from '../../application/payment-state';
import { formatMoney } from '../format-money';
import { describeSubscriptionFailure } from '../subscription-labels';

@Component({
  selector: 'app-payment-card',
  imports: [NzAlertModule, NzButtonModule, NzCardModule, NzSkeletonModule],
  templateUrl: './payment-card.html',
  styleUrl: './payment-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentCard {
  protected readonly payment = inject(PaymentState);

  protected readonly failure = computed(() => {
    const code = this.payment.failure();
    return code ? describeSubscriptionFailure(code) : null;
  });
  protected readonly details = computed(() => {
    const charge = this.payment.charge();
    if (charge === null) {
      return null;
    }
    return {
      qr: charge.qr,
      brebKey: charge.brebKey,
      amount: formatMoney(charge.amount),
      coverage: `Cubre del ${formatDay(charge.periodStart)} al ${formatDay(charge.periodEnd)}`,
      expiry: `El QR vence el ${formatMoment(charge.expiresAt)}`,
    };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.payment.stopPolling());
    void this.start();
  }

  protected async start(): Promise<void> {
    await this.payment.requestCharge();
    if (this.payment.charge() !== null) {
      this.payment.startPolling();
    }
  }

  protected verify(): Promise<void> {
    return this.payment.verify();
  }
}
