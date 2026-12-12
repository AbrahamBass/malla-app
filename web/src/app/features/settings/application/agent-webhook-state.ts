import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';

@Injectable()
export class AgentWebhookState {
  private readonly repository = inject(AgentWebhookRepository);
  private readonly currentUrl = signal<string | null>(null);
  private readonly newSecret = signal<string | null>(null);
  private readonly failureCode = signal<string | null>(null);
  private readonly saving = signal(false);
  private readonly loading = signal(false);

  readonly url = this.currentUrl.asReadonly();
  readonly secret = this.newSecret.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  async load(): Promise<boolean> {
    this.loading.set(true);
    const isLoaded = await this.attempt(async () => {
      const status = await this.repository.status();
      this.currentUrl.set(status.url);
    });
    this.loading.set(false);
    return isLoaded;
  }

  save(url: string): Promise<boolean> {
    return this.attempt(async () => {
      const setup = await this.repository.save(url);
      this.currentUrl.set(setup.url);
      this.newSecret.set(setup.secret);
    });
  }

  remove(): Promise<boolean> {
    return this.attempt(async () => {
      await this.repository.remove();
      this.currentUrl.set(null);
      this.newSecret.set(null);
    });
  }

  private async attempt(change: () => Promise<void>): Promise<boolean> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await change();
      return true;
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
