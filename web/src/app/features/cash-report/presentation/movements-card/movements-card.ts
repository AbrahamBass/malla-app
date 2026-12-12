import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { fromIsoDate, isoDateInDays, toIsoDate } from '../../../../shared/domain/iso-date';
import { CashReportState } from '../../application/cash-report-state';
import { CashMovement } from '../../domain/cash-movement';
import { MOVEMENT_CATEGORIES } from '../../domain/movement-category';
import { PAGE_SIZE } from '../../domain/movement-page';
import { MOVEMENT_TYPES } from '../../domain/movement-type';
import { PAYMENT_METHODS } from '../../domain/payment-method';
import { CATEGORY_LABELS, METHOD_LABELS, SOURCE_LABELS, TYPE_LABELS } from '../cash-labels';
import { formatMovementAmount } from '../movement-format';

const WEEK_DAYS = 6;

@Component({
  selector: 'app-movements-card',
  imports: [
    DatePipe,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzSkeletonModule,
    NzDatePickerModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
  ],
  templateUrl: './movements-card.html',
  styleUrl: './movements-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovementsCard {
  protected readonly state = inject(CashReportState);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly types = MOVEMENT_TYPES;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly categories = MOVEMENT_CATEGORIES;
  protected readonly typeLabels = TYPE_LABELS;
  protected readonly methodLabels = METHOD_LABELS;
  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly sourceLabels = SOURCE_LABELS;
  protected readonly toDate = fromIsoDate;
  protected readonly formatAmount = formatMovementAmount;

  protected readonly presets = {
    Hoy: () => [new Date(), new Date()],
    'Últimos 7 días': () => [fromIsoDate(isoDateInDays(-WEEK_DAYS)), new Date()],
    'Este mes': () => [this.startOfMonth(), new Date()],
  };

  protected readonly range = computed(() => {
    const { from, to } = this.state.filter();
    return from && to ? [fromIsoDate(from), fromIsoDate(to)] : [];
  });

  protected setRange(dates: Date[] | null): void {
    const [from, to] = dates ?? [];
    this.state.updateFilter({
      from: from ? toIsoDate(from) : null,
      to: to ? toIsoDate(to) : null,
    });
  }

  protected canVoid(movement: CashMovement): boolean {
    return movement.source === 'manual' && movement.status === 'active';
  }

  protected voidReasonOf(movement: CashMovement): string | null {
    return movement.status === 'voided' ? movement.voidReason : null;
  }

  private startOfMonth(): Date {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }
}
