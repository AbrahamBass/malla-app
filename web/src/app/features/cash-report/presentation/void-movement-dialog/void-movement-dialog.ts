import { ChangeDetectionStrategy, Component, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { CashReportState } from '../../application/cash-report-state';
import { formatMovementAmount } from '../movement-format';

@Component({
  selector: 'app-void-movement-dialog',
  imports: [FormsModule, NzModalModule, NzInputModule],
  templateUrl: './void-movement-dialog.html',
  styleUrl: './void-movement-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoidMovementDialog {
  protected readonly state = inject(CashReportState);

  protected readonly movement = this.state.voiding;
  protected readonly reason = linkedSignal({ source: this.state.voiding, computation: () => '' });
  protected readonly formatAmount = formatMovementAmount;

  protected hasReason(): boolean {
    return this.reason().trim().length > 0;
  }

  protected confirm(): void {
    const movement = this.movement();
    if (movement === null || !this.hasReason()) {
      return;
    }
    this.state.void(movement.id, this.reason());
  }

  protected cancel(): void {
    this.state.cancelVoiding();
  }
}
