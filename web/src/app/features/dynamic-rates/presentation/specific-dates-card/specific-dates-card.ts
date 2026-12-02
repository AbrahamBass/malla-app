import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTableModule } from 'ng-zorro-antd/table';
import { fromIsoDate } from '../../../../shared/domain/iso-date';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DateRate } from '../../domain/dynamic-rate';
import { dateRates } from '../../domain/rates-by-target';
import { describeSpan } from '../rate-format';

@Component({
  selector: 'app-specific-dates-card',
  imports: [DatePipe, DecimalPipe, NzCardModule, NzTableModule, NzButtonModule, NzIconModule],
  templateUrl: './specific-dates-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecificDatesCard {
  private readonly state = inject(DynamicRatesState);

  protected readonly rates = computed(() => dateRates(this.state.rates()));

  protected readonly toDate = fromIsoDate;
  protected readonly describeSpan = describeSpan;

  protected remove(rate: DateRate): void {
    this.state.remove(rate);
  }
}
