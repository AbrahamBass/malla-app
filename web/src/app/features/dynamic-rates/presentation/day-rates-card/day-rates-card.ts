import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { MINUTES_PER_DAY } from '../../../../shared/domain/time-of-day';
import { Weekday } from '../../../../shared/domain/weekday';
import { WEEKDAY_LABELS } from '../../../../shared/ui/weekday-labels';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DynamicRate } from '../../domain/dynamic-rate';
import { spanEnd, spanStart } from '../../domain/rate-span';
import { ratesOfWeekday } from '../../domain/rates-by-target';
import { describeSpan } from '../rate-format';

const PERCENT = 100;

@Component({
  selector: 'app-day-rates-card',
  imports: [DecimalPipe, NzCardModule, NzButtonModule, NzIconModule],
  templateUrl: './day-rates-card.html',
  styleUrl: './day-rates-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayRatesCard {
  private readonly state = inject(DynamicRatesState);

  readonly weekday = input.required<Weekday>();

  protected readonly label = computed(() => WEEKDAY_LABELS[this.weekday()]);
  protected readonly rates = computed(() => ratesOfWeekday(this.state.rates(), this.weekday()));
  protected readonly segments = computed(() =>
    this.rates().map((rate) => ({
      left: (spanStart(rate.span) / MINUTES_PER_DAY) * PERCENT,
      width: ((spanEnd(rate.span) - spanStart(rate.span)) / MINUTES_PER_DAY) * PERCENT,
    })),
  );

  protected readonly describeSpan = describeSpan;

  protected remove(rate: DynamicRate): void {
    this.state.remove(rate);
  }
}
