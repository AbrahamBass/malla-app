import { PaymentStatus } from '../../domain/booking-payment';

export interface PaymentStatusAppearance {
  readonly label: string;
  readonly color: string;
}

export const PAYMENT_STATUS_APPEARANCE: Readonly<Record<PaymentStatus, PaymentStatusAppearance>> = {
  paid: { label: 'Pagado', color: 'success' },
  pending: { label: 'Pendiente por pago', color: 'warning' },
  needs_review: { label: 'Revisar', color: 'orange' },
  failed: { label: 'Fallido', color: 'error' },
};
