import { DatePipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCalendarModule } from 'ng-zorro-antd/calendar';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { ExceptionsState } from '../../application/exceptions-state';
import { AvailabilityException, ExceptionRule } from '../../domain/availability-exception';
import {
  fromIsoDate,
  IsoDate,
  isPastDate,
  toggleDate,
  toIsoDate,
} from '../../../../shared/domain/iso-date';
import { isValidRange, TimeOfDay } from '../../../../shared/domain/time-of-day';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { TimeField } from '../../../../shared/ui/time-field/time-field';

const DEFAULT_FROM: TimeOfDay = '14:00';
const DEFAULT_TO: TimeOfDay = '16:00';
const DATE_FORMAT = 'd MMM y';

@Component({
  selector: 'app-exceptions-card',
  imports: [
    DatePipe,
    FormsModule,
    NzButtonModule,
    NzCalendarModule,
    NzCardModule,
    NzSkeletonModule,
    NzCheckboxModule,
    NzDividerModule,
    NzIconModule,
    NzTableModule,
    NzTagModule,
    TimeField,
  ],
  templateUrl: './exceptions-card.html',
  styleUrl: './exceptions-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExceptionsCard {
  protected readonly toDate = fromIsoDate;

  protected readonly selectedDates = signal<readonly IsoDate[]>([]);
  private readonly state = inject(ExceptionsState);
  private readonly confirmDialog = inject(ConfirmDialog);
  private readonly locale = inject(LOCALE_ID);
  protected readonly exceptions = this.state.exceptions;
  protected readonly isLoading = this.state.isLoading;
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });
  protected readonly isFullDay = signal(true);
  protected readonly from = signal<TimeOfDay>(DEFAULT_FROM);
  protected readonly to = signal<TimeOfDay>(DEFAULT_TO);

  protected readonly selectedSet = computed(() => new Set(this.selectedDates()));
  protected readonly exceptionDates = computed(
    () => new Set(this.exceptions().map((exception) => exception.date)),
  );
  protected readonly isRangeValid = computed(
    () => this.isFullDay() || isValidRange(this.from(), this.to()),
  );
  protected readonly canAdd = computed(
    () => this.selectedDates().length > 0 && this.isRangeValid(),
  );

  protected readonly isPastDate = (date: Date): boolean => isPastDate(date);

  protected isSelected(date: Date): boolean {
    return this.selectedSet().has(toIsoDate(date));
  }

  protected hasException(date: Date): boolean {
    return this.exceptionDates().has(toIsoDate(date));
  }

  protected toggle(date: Date): void {
    this.selectedDates.update((selected) => toggleDate(selected, toIsoDate(date)));
  }

  protected unselect(date: IsoDate): void {
    this.selectedDates.update((selected) => toggleDate(selected, date));
  }

  protected clearSelection(): void {
    this.selectedDates.set([]);
  }

  protected add(): void {
    const rule: ExceptionRule = this.isFullDay()
      ? { kind: 'full_day' }
      : { kind: 'time_range', from: this.from(), to: this.to() };
    void this.state.add(this.selectedDates(), rule);
    this.resetForm();
  }

  protected async remove(exception: AvailabilityException): Promise<void> {
    const date = formatDate(this.toDate(exception.date), DATE_FORMAT, this.locale);
    const isConfirmed = await this.confirmDialog.confirm({
      title: `¿Eliminar la excepción del ${date}?`,
      message: 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
    });
    if (isConfirmed) {
      void this.state.remove(exception);
    }
  }

  protected describe(exception: AvailabilityException): string {
    return exception.kind === 'full_day' ? 'Todo el día' : `${exception.from} – ${exception.to}`;
  }

  private resetForm(): void {
    this.selectedDates.set([]);
    this.isFullDay.set(true);
    this.from.set(DEFAULT_FROM);
    this.to.set(DEFAULT_TO);
  }
}
