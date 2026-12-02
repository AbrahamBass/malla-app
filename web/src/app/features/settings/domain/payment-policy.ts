export interface NewPaymentPolicy {
  readonly name: string;
  readonly percentage: number;
}

export interface PaymentPolicy extends NewPaymentPolicy {
  readonly id: string;
}
