export interface SubscriptionDto {
  readonly access: 'Trial' | 'Paid' | 'Grace' | 'Blocked';
  readonly status: 'Active' | 'Suspended' | 'Canceled';
  readonly blockReason: 'Unpaid' | 'Suspended' | 'Canceled' | null;
  readonly validUntil: string | null;
  readonly blockedAt: string | null;
  readonly daysLeft: number;
  readonly monthlyPrice: number;
  readonly hasPaid: boolean;
  readonly canPay: boolean;
  readonly nextPeriodStart: string | null;
  readonly nextPeriodEnd: string | null;
}

export interface ChargeDto {
  readonly invoiceId: string;
  readonly amount: number;
  readonly qr: string | null;
  readonly brebKey: string | null;
  readonly expiresAt: string;
  readonly periodStart: string;
  readonly periodEnd: string;
}

export interface InvoiceDto {
  readonly id: string;
  readonly sequence: number;
  readonly amount: number;
  readonly status: 'Pending' | 'Paid' | 'Void';
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly paidAt: string | null;
  readonly method: 'factus' | 'manual' | null;
  readonly createdAt: string;
}
