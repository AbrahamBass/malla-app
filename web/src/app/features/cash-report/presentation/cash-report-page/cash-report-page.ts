import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { CashReportState } from '../../application/cash-report-state';
import { MovementsCard } from '../movements-card/movements-card';
import { NewMovementCard } from '../new-movement-card/new-movement-card';
import { SummaryCard } from '../summary-card/summary-card';
import { VoidMovementDialog } from '../void-movement-dialog/void-movement-dialog';

@Component({
  selector: 'app-cash-report-page',
  imports: [NzGridModule, SummaryCard, NewMovementCard, MovementsCard, VoidMovementDialog],
  templateUrl: './cash-report-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CashReportPage {
  private readonly state = inject(CashReportState);

  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }
}
