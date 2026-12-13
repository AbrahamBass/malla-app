import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { SubscriptionState } from '../../application/subscription-state';
import { formatMoney } from '../format-money';
import { describeAccess, describeFacts } from '../subscription-labels';

@Component({
  selector: 'app-status-card',
  imports: [NzCardModule, NzDescriptionsModule, NzTagModule],
  templateUrl: './status-card.html',
  styleUrl: './status-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusCard {
  private readonly state = inject(SubscriptionState);

  protected readonly access = computed(() => {
    const subscription = this.state.subscription();
    return subscription ? describeAccess(subscription) : null;
  });
  protected readonly price = computed(() => {
    const subscription = this.state.subscription();
    return subscription ? formatMoney(subscription.monthlyPrice) : '';
  });
  protected readonly facts = computed(() => {
    const subscription = this.state.subscription();
    return subscription ? describeFacts(subscription) : [];
  });
}
