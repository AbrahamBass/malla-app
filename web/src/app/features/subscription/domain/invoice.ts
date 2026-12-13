export type InvoiceStatus = 'pending' | 'paid' | 'void';

export type InvoiceMethod = 'factus' | 'manual';

export interface Invoice {
  readonly id: string;
  readonly sequence: number;
  readonly amount: number;
  readonly status: InvoiceStatus;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly paidAt: string | null;
  readonly method: InvoiceMethod | null;
  readonly createdAt: string;
}
