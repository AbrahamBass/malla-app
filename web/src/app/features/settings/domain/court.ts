export interface NewCourt {
  readonly name: string;
  readonly category: string;
  readonly pricePerHour: number;
  readonly paymentPolicyId: string | null;
}

export interface Court extends NewCourt {
  readonly id: string;
}
