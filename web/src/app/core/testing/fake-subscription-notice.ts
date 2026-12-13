import { signal } from '@angular/core';
import { SubscriptionNotice, SubscriptionNoticeData } from '../subscription-notice';

export class FakeSubscriptionNotice extends SubscriptionNotice {
  readonly notice = signal<SubscriptionNoticeData | null>(null);
  readonly isBlocked = signal(false);
  refreshCalls = 0;

  async refresh(): Promise<void> {
    this.refreshCalls += 1;
  }
}
