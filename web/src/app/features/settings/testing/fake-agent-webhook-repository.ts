import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { AgentWebhookSetup, AgentWebhookStatus } from '../domain/agent-webhook';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';

export class FakeAgentWebhookRepository extends AgentWebhookRepository {
  isDown = false;
  rejection: string | null = null;
  private url: string | null = null;

  constructor(initialUrl: string | null = null) {
    super();
    this.url = initialUrl;
  }

  async status(): Promise<AgentWebhookStatus> {
    this.ensureUp();
    return { url: this.url, isConfigured: this.url !== null };
  }

  async save(url: string): Promise<AgentWebhookSetup> {
    this.ensureUp();
    this.ensureAccepted();
    this.url = url;
    return { url, secret: 'whsec_test-secret' };
  }

  async remove(): Promise<void> {
    this.ensureUp();
    this.url = null;
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
