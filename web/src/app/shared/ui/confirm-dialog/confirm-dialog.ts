import { inject, Injectable, Injector } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogView } from './confirm-dialog-view';
import { ConfirmOptions } from './confirm-options';

const DIALOG_WIDTH = 400;
const DIALOG_CLASS = 'confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmDialog {
  private readonly modals = Injector.create({
    providers: [NzModalService],
    parent: inject(Injector),
  }).get(NzModalService);

  async confirm(options: ConfirmOptions): Promise<boolean> {
    const modal = this.modals.create<ConfirmDialogView, ConfirmOptions, boolean>({
      nzContent: ConfirmDialogView,
      nzData: options,
      nzFooter: null,
      nzClosable: false,
      nzCentered: true,
      nzWidth: DIALOG_WIDTH,
      nzClassName: DIALOG_CLASS,
    });
    return (await firstValueFrom(modal.afterClose)) === true;
  }
}
