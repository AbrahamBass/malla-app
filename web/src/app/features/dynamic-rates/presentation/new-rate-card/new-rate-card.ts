import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { isPastDate, toIsoDate } from '../../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../../shared/domain/time-of-day';
import { Weekday, WEEKDAYS } from '../../../../shared/domain/weekday';
import { TimeField } from '../../../../shared/ui/time-field/time-field';
import { WEEKDAY_SHORT_LABELS } from '../../../../shared/ui/weekday-labels';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { RateTarget } from '../../domain/dynamic-rate';
import { isValidPricePerHour } from '../../domain/price';
import { findConflicts } from '../../domain/rate-conflicts';
import { FULL_DAY, isValidSpan, RateSpan } from '../../domain/rate-span';
import { describeConflict } from '../rate-format';

const DEFAULT_FROM: TimeOfDay = '20:00';
const DEFAULT_TO: TimeOfDay = '22:00';
const PRICE_STEP = 1000;

@Component({
  selector: 'app-new-rate-card',
  imports: [
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzCheckboxModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputNumberModule,
    TimeField,
  ],
  templateUrl: './new-rate-card.html',
  styleUrl: './new-rate-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewRateCard {
  private readonly state = inject(DynamicRatesState);

  protected readonly weekdays = WEEKDAYS;
  protected readonly shortLabels = WEEKDAY_SHORT_LABELS;
  protected readonly priceStep = PRICE_STEP;
  protected readonly isPastDate = (date: Date): boolean => isPastDate(date);

  protected readonly isSpecificDate = signal(false);
  protected readonly selectedWeekdays = signal<readonly Weekday[]>([]);
  protected readonly date = signal<Date | null>(null);
  protected readonly price = signal<number | null>(null);
  protected readonly isFullDay = signal(true);
  protected readonly from = signal<TimeOfDay>(DEFAULT_FROM);
  protected readonly to = signal<TimeOfDay>(DEFAULT_TO);

  protected readonly targets = computed<RateTarget[]>(() => {
    const date = this.date();
    if (this.isSpecificDate()) {
      return date ? [{ kind: 'date', date: toIsoDate(date) }] : [];
    }
    return this.selectedWeekdays().map((weekday) => ({ kind: 'weekday', weekday }));
  });
  protected readonly span = computed<RateSpan>(() =>
    this.isFullDay() ? FULL_DAY : { kind: 'time_range', from: this.from(), to: this.to() },
  );
  protected readonly isSpanValid = computed(() => isValidSpan(this.span()));
  protected readonly conflictMessages = computed(() =>
    this.isSpanValid()
      ? findConflicts(this.state.rates(), this.targets(), this.span()).map(describeConflict)
      : [],
  );
  protected readonly canAdd = computed(
    () =>
      this.targets().length > 0 &&
      isValidPricePerHour(this.price()) &&
      this.isSpanValid() &&
      this.conflictMessages().length === 0,
  );

  protected isSelected(weekday: Weekday): boolean {
    return this.selectedWeekdays().includes(weekday);
  }

  protected toggleWeekday(weekday: Weekday, isChecked: boolean): void {
    this.selectedWeekdays.update((selected) =>
      isChecked
        ? WEEKDAYS.filter((day) => day === weekday || selected.includes(day))
        : selected.filter((day) => day !== weekday),
    );
  }

  protected add(): void {
    const pricePerHour = this.price();
    if (!this.canAdd() || !isValidPricePerHour(pricePerHour)) {
      return;
    }
    this.state.add({ targets: this.targets(), span: this.span(), pricePerHour });
    this.resetForm();
  }

  private resetForm(): void {
    this.selectedWeekdays.set([]);
    this.date.set(null);
    this.price.set(null);
    this.isFullDay.set(true);
    this.from.set(DEFAULT_FROM);
    this.to.set(DEFAULT_TO);
  }
}
