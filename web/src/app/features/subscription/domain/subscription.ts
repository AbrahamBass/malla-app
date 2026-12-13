export type Access = 'trial' | 'paid' | 'grace' | 'blocked';

export type SubscriptionStatus = 'active' | 'suspended' | 'canceled';

export type BlockReason = 'unpaid' | 'suspended' | 'canceled';

export interface Subscription {
  readonly access: Access;
  readonly status: SubscriptionStatus;
  readonly blockReason: BlockReason | null;
  readonly validUntil: string | null;
  readonly blockedAt: string | null;
  readonly daysLeft: number;
  readonly monthlyPrice: number;
  readonly hasPaid: boolean;
  readonly canPay: boolean;
  readonly nextPeriodStart: string | null;
  readonly nextPeriodEnd: string | null;
}
