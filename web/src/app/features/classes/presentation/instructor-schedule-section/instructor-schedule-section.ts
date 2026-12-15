import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { IsoDate, toIsoDate, toggleDate } from '../../../../shared/domain/iso-date';
import { Weekday, WEEKDAYS } from '../../../../shared/domain/weekday';
import { formatFullDay } from '../../../../shared/ui/format-date';
import { WEEKDAY_LABELS } from '../../../../shared/ui/weekday-labels';
import { INITIAL_CLASS_DATE } from '../../application/initial-class-date';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import {
  addWindow,
  changeWindow,
  findDayIssue,
  findWindowIssue,
  HourWindow,
  removeWindow,
  toScheduleWindows,
  toWeekWindows,
  WeekWindows,
} from '../../domain/weekly-windows';
import { describeClassFailure } from '../class-failure-messages';
import { END_HOUR_OPTIONS, START_HOUR_OPTIONS } from '../hour-options';
import { InstructorFailure } from '../instructor-failure/instructor-failure';
import { isSameValue } from '../same-value';

interface DayRow {
  readonly weekday: Weekday;
  readonly label: string;
  readonly windows: readonly HourWindow[];
  readonly issue: string | null;
}

@Component({
  selector: 'app-instructor-schedule-section',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDatePickerModule,
    NzIconModule,
    NzSelectModule,
    InstructorFailure,
  ],
  templateUrl: './instructor-schedule-section.html',
  styleUrl: './instructor-schedule-section.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorScheduleSection {
  readonly instructor = input.required<Instructor>();

  protected readonly state = inject(InstructorsState);
  private readonly today = inject(INITIAL_CLASS_DATE);

  protected readonly startOptions = START_HOUR_OPTIONS;
  protected readonly endOptions = END_HOUR_OPTIONS;
  private readonly savedWindows = computed(() => this.instructor().windows, {
    equal: isSameValue,
  });
  private readonly savedDaysOff = computed(() => this.instructor().daysOff, {
    equal: isSameValue,
  });
  protected readonly week = linkedSignal<WeekWindows>(() => toWeekWindows(this.savedWindows()));
  protected readonly daysOff = linkedSignal<readonly IsoDate[]>(() => this.savedDaysOff());
  protected readonly pickedDay = signal<Date | null>(null);
  protected readonly isSaving = computed(() => this.state.savingSection() === 'schedule');
  protected readonly rows = computed<readonly DayRow[]>(() =>
    WEEKDAYS.map((weekday) => {
      const windows = this.week()[weekday];
      const issue = findDayIssue(windows);
      return {
        weekday,
        label: WEEKDAY_LABELS[weekday],
        windows,
        issue: issue === null ? null : describeClassFailure(issue),
      };
    }),
  );
  protected readonly canSave = computed(
    () => findWindowIssue(this.week()) === null && !this.isSaving(),
  );
  protected readonly isPastDay = (date: Date): boolean => toIsoDate(date) < this.today;
  protected readonly dayOffLabels = computed(() =>
    this.daysOff().map((date) => ({ date, label: formatFullDay(date) })),
  );

  protected add(weekday: Weekday): void {
    this.week.update((week) => addWindow(week, weekday));
  }

  protected remove(weekday: Weekday, index: number): void {
    this.week.update((week) => removeWindow(week, weekday, index));
  }

  protected change(weekday: Weekday, index: number, change: Partial<HourWindow>): void {
    this.week.update((week) => changeWindow(week, weekday, index, change));
  }

  protected addDayOff(date: Date | null): void {
    if (date === null) {
      return;
    }
    const isoDate = toIsoDate(date);
    if (!this.daysOff().includes(isoDate)) {
      this.daysOff.update((days) => toggleDate(days, isoDate));
    }
    this.pickedDay.set(null);
  }

  protected removeDayOff(date: IsoDate): void {
    this.daysOff.update((days) => toggleDate(days, date));
  }

  protected async save(): Promise<void> {
    if (this.canSave()) {
      await this.state.saveSchedule(this.instructor().id, {
        windows: toScheduleWindows(this.week()),
        daysOff: this.daysOff(),
      });
    }
  }
}
