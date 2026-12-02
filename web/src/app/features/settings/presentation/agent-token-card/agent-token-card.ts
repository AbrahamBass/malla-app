import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { GetAgentTokenPrefix } from '../../application/get-agent-token-prefix';
import { RegenerateAgentToken } from '../../application/regenerate-agent-token';

@Component({
  selector: 'app-agent-token-card',
  imports: [NzCardModule, NzFormModule, NzInputModule, NzButtonModule, NzPopconfirmModule],
  templateUrl: './agent-token-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgentTokenCard {
  private readonly getPrefix = inject(GetAgentTokenPrefix);
  private readonly regenerateToken = inject(RegenerateAgentToken);

  protected readonly prefix = signal<string | null>(null);
  protected readonly newToken = signal<string | null>(null);
  protected readonly hasFailed = signal(false);
  protected readonly isWorking = signal(false);

  constructor() {
    void this.attempt(async () => this.prefix.set(await this.getPrefix.execute()));
  }

  protected regenerate(): Promise<void> {
    return this.attempt(async () => {
      const created = await this.regenerateToken.execute();
      this.newToken.set(created.token);
      this.prefix.set(created.prefix);
    });
  }

  private async attempt(action: () => Promise<void>): Promise<void> {
    this.isWorking.set(true);
    this.hasFailed.set(false);
    try {
      await action();
    } catch {
      this.hasFailed.set(true);
    }
    this.isWorking.set(false);
  }
}
