import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { ConfirmOptions, ConfirmTone } from './confirm-options';

const DEFAULT_CONFIRM_LABEL = 'Confirmar';
const DEFAULT_TONE: ConfirmTone = 'danger';

const TONE_ICONS: Record<ConfirmTone, string> = {
  danger: 'delete',
  warning: 'exclamation-circle',
};

@Component({
  selector: 'app-confirm-dialog-view',
  imports: [NzButtonModule, NzIconModule],
  templateUrl: './confirm-dialog-view.html',
  styleUrl: './confirm-dialog-view.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogView {
  private readonly modal = inject<NzModalRef<ConfirmDialogView, boolean>>(NzModalRef);
  private readonly options = inject<ConfirmOptions>(NZ_MODAL_DATA);

  protected readonly title = this.options.title;
  protected readonly message = this.options.message;
  protected readonly confirmLabel = this.options.confirmLabel ?? DEFAULT_CONFIRM_LABEL;
  protected readonly tone = this.options.tone ?? DEFAULT_TONE;
  protected readonly icon = TONE_ICONS[this.tone];

  protected accept(): void {
    this.modal.close(true);
  }

  protected cancel(): void {
    this.modal.close(false);
  }
}
