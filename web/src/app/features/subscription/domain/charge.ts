export interface Charge {
  readonly invoiceId: string;
  readonly amount: number;
  readonly qr: string | null;
  readonly brebKey: string | null;
  readonly expiresAt: string;
  readonly periodStart: string;
  readonly periodEnd: string;
}
