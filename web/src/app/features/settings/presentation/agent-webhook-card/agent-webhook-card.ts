import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { copyText } from '../../../../shared/ui/copy-text';
import { AgentWebhookState } from '../../application/agent-webhook-state';

type CopyState = 'idle' | 'copied' | 'failed';

const COPY_LABELS: Readonly<Record<CopyState, string>> = {
  idle: 'Copiar',
  copied: 'Copiado',
  failed: 'No se pudo copiar',
};

@Component({
  selector: 'app-agent-webhook-card',
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSkeletonModule,
  ],
  templateUrl: './agent-webhook-card.html',
  styleUrl: './agent-webhook-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgentWebhookCard {
  protected readonly state = inject(AgentWebhookState);
  private readonly confirmDialog = inject(ConfirmDialog);
  private readonly copyState = signal<CopyState>('idle');

  protected readonly form = inject(NonNullableFormBuilder).group({
    url: ['', Validators.required],
  });
  protected readonly copyLabel = computed(() => COPY_LABELS[this.copyState()]);
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load().then(() => this.form.controls.url.setValue(this.state.url() ?? ''));
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      return;
    }
    this.copyState.set('idle');
    await this.state.save(this.form.controls.url.value.trim());
  }

  protected async remove(): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Quitar el aviso al agente?',
      message: 'Se dejarán de enviar notificaciones de pago a esta URL.',
      confirmLabel: 'Quitar',
      tone: 'danger',
    });
    if (isConfirmed && (await this.state.remove())) {
      this.form.reset();
    }
  }

  protected async copy(secret: string): Promise<void> {
    try {
      await copyText(secret);
      this.copyState.set('copied');
    } catch {
      this.copyState.set('failed');
    }
  }
}
