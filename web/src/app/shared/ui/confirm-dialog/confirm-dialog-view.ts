import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { ConfirmOptions, ConfirmTone } from './confirm-options';

const DEFAULT_TONE: ConfirmTone = 'danger';
const BAND_LABEL = 'Atención';

const TONE_ICONS: Record<ConfirmTone, string> = {
  danger: 'delete',
  warning: 'exclamation-circle',
};

@Component({
  selector: 'app-confirm-dialog-view',
  imports: [NzIconModule],
  templateUrl: './confirm-dialog-view.html',
  styleUrl: './confirm-dialog-view.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogView {
  private readonly options = inject<ConfirmOptions>(NZ_MODAL_DATA);

  protected readonly title = this.options.title;
  protected readonly message = this.options.message;
  protected readonly tone = this.options.tone ?? DEFAULT_TONE;
  protected readonly icon = TONE_ICONS[this.tone];
  protected readonly bandLabel = BAND_LABEL;
}
