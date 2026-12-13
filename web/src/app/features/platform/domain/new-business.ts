export interface NewBusiness {
  readonly businessName: string;
  readonly fullName: string;
  readonly username: string;
}

export interface BusinessCredentials {
  readonly businessId: string;
  readonly username: string;
  readonly temporaryPassword: string;
  readonly agentToken: string;
  readonly trialEndsAt: string;
}

export interface ManualPayment {
  readonly amount: number | null;
  readonly note: string | null;
}
