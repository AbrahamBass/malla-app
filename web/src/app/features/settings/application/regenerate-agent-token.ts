import { inject, Injectable } from '@angular/core';
import { AgentToken } from '../domain/agent-token';
import { AgentTokenRepository } from '../domain/agent-token-repository';

@Injectable()
export class RegenerateAgentToken {
  private readonly repository = inject(AgentTokenRepository);

  execute(): Promise<AgentToken> {
    return this.repository.regenerate();
  }
}
