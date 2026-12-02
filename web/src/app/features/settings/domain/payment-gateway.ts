export interface GatewayCredentials {
  readonly email: string;
  readonly password: string;
}

export interface GatewayStatus {
  readonly isConfigured: boolean;
  readonly email: string | null;
}

export interface GatewayWebhook {
  readonly webhookUrl: string;
  readonly webhookKey: string;
}
