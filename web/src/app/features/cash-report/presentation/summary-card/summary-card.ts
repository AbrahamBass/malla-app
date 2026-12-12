import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { formatPrice } from '../../../../shared/ui/format-price';
import { CashReportState } from '../../application/cash-report-state';
import { PAYMENT_METHODS } from '../../domain/payment-method';
import { METHOD_LABELS } from '../cash-labels';
import { formatSigned } from '../movement-format';

@Component({
  selector: 'app-summary-card',
  imports: [NzCardModule, NzSkeletonModule],
  templateUrl: './summary-card.html',
  styleUrl: './summary-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SummaryCard {
  private readonly state = inject(CashReportState);

  protected readonly isLoading = this.state.isLoading;
  protected readonly summary = this.state.summary;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly methodLabels = METHOD_LABELS;
  protected readonly isBalanceNegative = computed(() => this.summary().balance < 0);

  protected readonly formatPrice = formatPrice;
  protected readonly formatSigned = formatSigned;
}
