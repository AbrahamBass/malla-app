import { PAYMENT_METHODS, PaymentMethod } from '../../domain/booking-payment';

export type PaymentChoice = PaymentMethod | 'pending';

export interface PaymentOption<T extends string = PaymentChoice> {
  readonly value: T;
  readonly label: string;
  readonly icon: string;
}

interface MethodAppearance {
  readonly label: string;
  readonly icon: string;
}

export const METHOD_APPEARANCE: Readonly<Record<PaymentMethod, MethodAppearance>> = {
  cash: { label: 'Efectivo', icon: 'booking-cash' },
  card_terminal: { label: 'Datáfono', icon: 'booking-card' },
  transfer: { label: 'Transferencia', icon: 'booking-transfer' },
};

export const PAYMENT_METHOD_OPTIONS: readonly PaymentOption<PaymentMethod>[] = PAYMENT_METHODS.map(
  (value) => ({ value, ...METHOD_APPEARANCE[value] }),
);

export const PAYMENT_CHOICE_OPTIONS: readonly PaymentOption[] = [
  { value: 'pending', label: 'Pago pendiente', icon: 'booking-pending' },
  ...PAYMENT_METHOD_OPTIONS,
];
