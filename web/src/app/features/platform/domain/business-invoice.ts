export type BusinessInvoiceStatus = 'pending' | 'paid' | 'void';

export type BusinessInvoiceMethod = 'factus' | 'manual';

export interface BusinessInvoice {
  readonly id: string;
  readonly sequence: number;
  readonly amount: number;
  readonly status: BusinessInvoiceStatus;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly paidAt: string | null;
  readonly method: BusinessInvoiceMethod | null;
  readonly createdAt: string;
}
