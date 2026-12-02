import { ManualPaymentMethod } from '../../domain/new-booking';

export type PaymentChoice = ManualPaymentMethod | 'pending';

export const PAYMENT_OPTIONS: readonly { readonly value: PaymentChoice; readonly label: string }[] =
  [
    { value: 'pending', label: 'Pago pendiente' },
    { value: 'cash', label: 'Efectivo' },
    { value: 'card_terminal', label: 'Datáfono' },
    { value: 'transfer', label: 'Transferencia' },
  ];
