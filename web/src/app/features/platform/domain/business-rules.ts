import { Business } from './business';

export const MIN_TRIAL_DAYS = 1;
export const MAX_TRIAL_DAYS = 365;
export const MIN_PAYMENT_AMOUNT = 1;
export const MAX_PAYMENT_AMOUNT = 100_000_000;
export const MAX_PAYMENT_NOTE_LENGTH = 200;
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,60}$/;

export function canExtendTrial(business: Business): boolean {
  return !business.hasPaid && business.status !== 'canceled';
}

export function canSuspend(business: Business): boolean {
  return business.status === 'active';
}

export function canReactivate(business: Business): boolean {
  return business.status === 'suspended';
}

export function canHideListing(business: Business): boolean {
  return business.listing === 'published';
}

export function canShowListing(business: Business): boolean {
  return business.listing === 'hidden';
}

export function canRegisterPayment(business: Business): boolean {
  return business.status !== 'canceled';
}

export function isValidTrialDays(days: number): boolean {
  return Number.isInteger(days) && days >= MIN_TRIAL_DAYS && days <= MAX_TRIAL_DAYS;
}

export function isValidPaymentAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount >= MIN_PAYMENT_AMOUNT && amount <= MAX_PAYMENT_AMOUNT;
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}
