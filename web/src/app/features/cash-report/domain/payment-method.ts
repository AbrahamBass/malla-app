export const PAYMENT_METHODS = ['cash', 'card_terminal', 'transfer', 'other'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
