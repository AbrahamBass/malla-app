import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { AgentWebhookSetup, AgentWebhookStatus } from '../domain/agent-webhook';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';

const URL = '/api/agent-webhook';

@Injectable()
export class AgentWebhookHttpRepository extends AgentWebhookRepository {
  private readonly http = inject(HttpClient);

  status(): Promise<AgentWebhookStatus> {
    return rejectingChanges(firstValueFrom(this.http.get<AgentWebhookStatus>(URL)));
  }

  save(url: string): Promise<AgentWebhookSetup> {
    return rejectingChanges(firstValueFrom(this.http.put<AgentWebhookSetup>(URL, { url })));
  }

  async remove(): Promise<void> {
    await rejectingChanges(firstValueFrom(this.http.delete<void>(URL)));
  }
}
