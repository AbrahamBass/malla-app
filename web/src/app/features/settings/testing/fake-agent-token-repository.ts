import { AgentToken } from '../domain/agent-token';
import { AgentTokenRepository } from '../domain/agent-token-repository';

export class FakeAgentTokenRepository extends AgentTokenRepository {
  isDown = false;

  async findPrefix(): Promise<string | null> {
    this.ensureUp();
    return 'spk_current';
  }

  async regenerate(): Promise<AgentToken> {
    this.ensureUp();
    return { token: 'spk_replacement-token', prefix: 'spk_replacem' };
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }
}
