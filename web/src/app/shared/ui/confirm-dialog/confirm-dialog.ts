import { inject, Injectable, Injector } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogView } from './confirm-dialog-view';
import { ConfirmOptions } from './confirm-options';

const DIALOG_WIDTH = 460;
const DIALOG_CLASS = 'booking-modal confirm-dialog';
const DIALOG_TITLE = 'Confirmar acción';
const DEFAULT_CONFIRM_LABEL = 'Confirmar';
const CANCEL_LABEL = 'Cancelar';

@Injectable({ providedIn: 'root' })
export class ConfirmDialog {
  private readonly modals = Injector.create({
    providers: [NzModalService],
    parent: inject(Injector),
  }).get(NzModalService);

  async confirm(options: ConfirmOptions): Promise<boolean> {
    let isConfirmed = false;
    const modal = this.modals.create<ConfirmDialogView, ConfirmOptions>({
      nzTitle: DIALOG_TITLE,
      nzContent: ConfirmDialogView,
      nzData: options,
      nzOkText: options.confirmLabel ?? DEFAULT_CONFIRM_LABEL,
      nzCancelText: CANCEL_LABEL,
      nzAutofocus: 'cancel',
      nzOnOk: () => {
        isConfirmed = true;
      },
      nzCentered: true,
      nzWidth: DIALOG_WIDTH,
      nzClassName: DIALOG_CLASS,
    });
    await firstValueFrom(modal.afterClose);
    return isConfirmed;
  }
}
