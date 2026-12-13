import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { Session } from '../../core/session/session';
import { SubscriptionNotice } from '../../core/subscription-notice';
import { describeNotice } from './notice-message';

@Component({
  selector: 'app-subscription-banner',
  imports: [NzAlertModule, NzButtonModule, RouterLink],
  templateUrl: './subscription-banner.html',
  styleUrl: './subscription-banner.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionBanner {
  private readonly subscriptionNotice = inject(SubscriptionNotice);
  private readonly session = inject(Session);

  protected readonly message = computed(() => {
    const notice = this.subscriptionNotice.notice();
    return notice ? describeNotice(notice, this.session.isAdmin()) : null;
  });
}
