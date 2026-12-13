import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { copyText } from '../../../../shared/ui/copy-text';
import { formatFullDay } from '../../../../shared/ui/format-date';
import { BusinessesState } from '../../application/businesses-state';

type CopyState = 'idle' | 'copied' | 'failed';

type FieldKey = 'username' | 'temporaryPassword' | 'agentToken';

const COPY_LABELS: Readonly<Record<CopyState, string>> = {
  idle: 'Copiar',
  copied: 'Copiado',
  failed: 'No se pudo copiar: selecciona el texto y cópialo a mano',
};

@Component({
  selector: 'app-credentials-dialog',
  imports: [NzAlertModule, NzButtonModule, NzModalModule],
  templateUrl: './credentials-dialog.html',
  styleUrl: './credentials-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CredentialsDialog {
  private readonly state = inject(BusinessesState);

  protected readonly credentials = this.state.credentials;
  protected readonly isOpen = computed(() => this.credentials() !== null);
  protected readonly copyStates = linkedSignal<
    unknown,
    Readonly<Partial<Record<FieldKey, CopyState>>>
  >({
    source: this.credentials,
    computation: () => ({}),
  });
  protected readonly trialEnd = computed(() => {
    const current = this.credentials();
    return current ? formatFullDay(current.trialEndsAt) : '';
  });
  protected readonly fields = computed(() => {
    const current = this.credentials();
    if (current === null) {
      return [];
    }
    return [
      { key: 'username' as const, label: 'Usuario', value: current.username },
      {
        key: 'temporaryPassword' as const,
        label: 'Contraseña temporal',
        value: current.temporaryPassword,
      },
      { key: 'agentToken' as const, label: 'Token del agente', value: current.agentToken },
    ].map((field) => ({
      ...field,
      copyLabel: COPY_LABELS[this.copyStates()[field.key] ?? 'idle'],
    }));
  });

  protected async copy(key: FieldKey, value: string): Promise<void> {
    const result = await this.attemptCopy(value);
    this.copyStates.update((states) => ({ ...states, [key]: result }));
  }

  protected close(): void {
    this.state.dismissCredentials();
  }

  private async attemptCopy(value: string): Promise<CopyState> {
    try {
      await copyText(value);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
