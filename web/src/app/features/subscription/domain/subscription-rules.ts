import { SubscriptionNoticeData } from '../../../core/subscription-notice';
import { Subscription } from './subscription';

export const NOTICE_DAYS = 5;

export function isRestricted(subscription: Subscription): boolean {
  return subscription.access === 'blocked';
}

export function needsSupport(subscription: Subscription): boolean {
  const isUnpaid = subscription.blockReason === 'unpaid';
  return subscription.status !== 'active' || (subscription.blockReason !== null && !isUnpaid);
}

export function canPayNow(subscription: Subscription, isAdmin: boolean): boolean {
  return isAdmin && subscription.canPay && !needsSupport(subscription);
}

export function hasPaymentLanded(before: Subscription | null, after: Subscription): boolean {
  if (after.access !== 'paid') {
    return false;
  }
  return before?.access !== 'paid' || isLater(after.validUntil, before.validUntil);
}

export function findNotice(subscription: Subscription): SubscriptionNoticeData | null {
  const { access, daysLeft, canPay } = subscription;
  if (access === 'trial' && daysLeft <= NOTICE_DAYS) {
    return notice(subscription, 'trial_ending', subscription.validUntil);
  }
  if (access === 'grace') {
    return notice(subscription, 'grace', subscription.blockedAt);
  }
  if (access === 'paid' && canPay && daysLeft <= NOTICE_DAYS) {
    return notice(subscription, 'renewal_due', subscription.validUntil);
  }
  return null;
}

function notice(
  subscription: Subscription,
  kind: SubscriptionNoticeData['kind'],
  deadline: string | null,
): SubscriptionNoticeData {
  return { kind, daysLeft: subscription.daysLeft, deadline, canPay: subscription.canPay };
}

function isLater(candidate: string | null, reference: string | null): boolean {
  if (candidate === null) {
    return false;
  }
  return reference === null || Date.parse(candidate) > Date.parse(reference);
}
