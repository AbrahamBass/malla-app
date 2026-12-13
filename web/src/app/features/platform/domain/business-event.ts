export type BusinessEventType =
  | 'trial_started'
  | 'trial_extended'
  | 'suspended'
  | 'reactivated'
  | 'canceled'
  | 'payment_applied'
  | 'manual_payment'
  | 'duplicate_payment'
  | 'short_payment'
  | 'invoice_created';

export interface BusinessEvent {
  readonly type: BusinessEventType;
  readonly detail: string | null;
  readonly actor: string;
  readonly occurredAt: string;
}

const REVIEW_EVENT_TYPES: readonly BusinessEventType[] = ['duplicate_payment', 'short_payment'];

export function needsReview(event: BusinessEvent): boolean {
  return REVIEW_EVENT_TYPES.includes(event.type);
}

export function findReviewEvents(events: readonly BusinessEvent[]): readonly BusinessEvent[] {
  return events.filter(needsReview);
}
