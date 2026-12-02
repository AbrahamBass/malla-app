import { inject, Injectable } from '@angular/core';
import { AgentTokenRepository } from '../domain/agent-token-repository';

@Injectable()
export class GetAgentTokenPrefix {
  private readonly repository = inject(AgentTokenRepository);

  execute(): Promise<string | null> {
    return this.repository.findPrefix();
  }
}
