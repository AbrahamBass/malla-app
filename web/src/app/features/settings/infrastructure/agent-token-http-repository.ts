import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AgentToken } from '../domain/agent-token';
import { AgentTokenRepository } from '../domain/agent-token-repository';

const URL = '/api/agent-token';

@Injectable()
export class AgentTokenHttpRepository extends AgentTokenRepository {
  private readonly http = inject(HttpClient);

  async findPrefix(): Promise<string | null> {
    const status = await firstValueFrom(this.http.get<{ prefix: string | null }>(URL));
    return status.prefix;
  }

  regenerate(): Promise<AgentToken> {
    return firstValueFrom(this.http.post<AgentToken>(URL, null));
  }
}
