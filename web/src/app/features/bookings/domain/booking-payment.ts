export const PAYMENT_METHODS = ['cash', 'card_terminal', 'transfer'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'needs_review';

export interface BookingPayment {
  readonly id: string;
  readonly method: PaymentMethod;
  readonly amount: number;
  readonly status: PaymentStatus;
  readonly createdAt: string;
  readonly paidAt: string | null;
  readonly qr: string | null;
  readonly brebKey: string | null;
}

export interface NewPayment {
  readonly method: PaymentMethod;
  readonly amount: number;
}
