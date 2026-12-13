import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { formatDay, formatFullDay } from '../../../../shared/ui/format-date';
import { InvoicesState } from '../../application/invoices-state';
import { formatMoney } from '../format-money';
import { INVOICE_METHOD_LABELS, INVOICE_STATUS_LABELS } from '../subscription-labels';

const NOT_PAID = '—';

@Component({
  selector: 'app-invoices-card',
  imports: [NzAlertModule, NzCardModule, NzSkeletonModule, NzTableModule, NzTagModule],
  templateUrl: './invoices-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoicesCard {
  protected readonly state = inject(InvoicesState);

  protected readonly rows = computed(() =>
    this.state.items().map((invoice) => ({
      id: invoice.id,
      sequence: invoice.sequence,
      period: `${formatDay(invoice.periodStart)} al ${formatDay(invoice.periodEnd)}`,
      amount: formatMoney(invoice.amount),
      status: INVOICE_STATUS_LABELS[invoice.status],
      paidAt: invoice.paidAt ? formatFullDay(invoice.paidAt) : NOT_PAID,
      method: invoice.method ? INVOICE_METHOD_LABELS[invoice.method] : NOT_PAID,
    })),
  );
}
