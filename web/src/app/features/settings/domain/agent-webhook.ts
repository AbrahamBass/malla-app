export interface AgentWebhookStatus {
  readonly url: string | null;
  readonly isConfigured: boolean;
}

export interface AgentWebhookSetup {
  readonly url: string;
  readonly secret: string;
}
