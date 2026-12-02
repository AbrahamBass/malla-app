import { IsoDate } from '../../../shared/domain/iso-date';

export type ManualPaymentMethod = 'cash' | 'card_terminal' | 'transfer';

export interface ManualPayment {
  readonly method: ManualPaymentMethod;
  readonly amount: number;
}

export interface NewBooking {
  readonly courtId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly payment: ManualPayment | null;
}
