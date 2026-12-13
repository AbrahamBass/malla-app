import { Signal } from '@angular/core';

export const SUBSCRIPTION_URL = '/subscription';

export type SubscriptionNoticeKind = 'trial_ending' | 'grace' | 'renewal_due';

export interface SubscriptionNoticeData {
  readonly kind: SubscriptionNoticeKind;
  readonly daysLeft: number;
  readonly deadline: string | null;
  readonly canPay: boolean;
}

export abstract class SubscriptionNotice {
  abstract readonly notice: Signal<SubscriptionNoticeData | null>;
  abstract readonly isBlocked: Signal<boolean>;
  abstract refresh(): Promise<void>;
}
