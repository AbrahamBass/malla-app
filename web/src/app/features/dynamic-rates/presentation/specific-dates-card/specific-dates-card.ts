import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { fromIsoDate } from '../../../../shared/domain/iso-date';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DateRate } from '../../domain/dynamic-rate';
import { dateRates } from '../../domain/rates-by-target';
import { describeRate, describeSpan } from '../rate-format';

@Component({
  selector: 'app-specific-dates-card',
  imports: [
    DatePipe,
    DecimalPipe,
    NzCardModule,
    NzSkeletonModule,
    NzTableModule,
    NzButtonModule,
    NzIconModule,
  ],
  templateUrl: './specific-dates-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecificDatesCard {
  private readonly state = inject(DynamicRatesState);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly isLoading = this.state.isLoading;
  protected readonly rates = computed(() => dateRates(this.state.rates()));

  protected readonly toDate = fromIsoDate;
  protected readonly describeSpan = describeSpan;

  protected async remove(rate: DateRate): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: `¿Eliminar la tarifa del ${describeRate(rate)}?`,
      message: 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
    });
    if (isConfirmed) {
      this.state.remove(rate);
    }
  }
}
