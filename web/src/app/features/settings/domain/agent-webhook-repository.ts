import { AgentWebhookSetup, AgentWebhookStatus } from './agent-webhook';

export abstract class AgentWebhookRepository {
  abstract status(): Promise<AgentWebhookStatus>;
  abstract save(url: string): Promise<AgentWebhookSetup>;
  abstract remove(): Promise<void>;
}
