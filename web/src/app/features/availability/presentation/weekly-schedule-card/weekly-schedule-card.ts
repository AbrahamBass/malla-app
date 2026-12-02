import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { TimeOfDay } from '../../../../shared/domain/time-of-day';
import { Weekday } from '../../../../shared/domain/weekday';
import { TimeField } from '../../../../shared/ui/time-field/time-field';
import { WEEKDAY_LABELS } from '../../../../shared/ui/weekday-labels';
import { WeeklyScheduleState } from '../../application/weekly-schedule-state';
import { isDayScheduleValid } from '../../domain/day-schedule';
import { isValidMaxDaysAhead, MAX_DAYS_AHEAD, MIN_DAYS_AHEAD } from '../../domain/max-days-ahead';
import { INITIAL_MAX_DAYS_AHEAD } from '../availability-preview';

@Component({
  selector: 'app-weekly-schedule-card',
  imports: [
    FormsModule,
    NzCardModule,
    NzButtonModule,
    NzDividerModule,
    NzIconModule,
    NzInputNumberModule,
    NzSwitchModule,
    TimeField,
  ],
  templateUrl: './weekly-schedule-card.html',
  styleUrl: './weekly-schedule-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeeklyScheduleCard {
  private readonly schedule = inject(WeeklyScheduleState);

  protected readonly labels = WEEKDAY_LABELS;
  protected readonly minDaysAhead = MIN_DAYS_AHEAD;
  protected readonly maxDaysAheadLimit = MAX_DAYS_AHEAD;
  protected readonly isDayValid = isDayScheduleValid;

  protected readonly week = this.schedule.week;
  protected readonly maxDaysAhead = signal<number | null>(INITIAL_MAX_DAYS_AHEAD);
  protected readonly canSave = computed(
    () => this.week().every(isDayScheduleValid) && isValidMaxDaysAhead(this.maxDaysAhead()),
  );

  protected setActive(weekday: Weekday, isActive: boolean): void {
    this.schedule.setActive(weekday, isActive);
  }

  protected setOpensAt(weekday: Weekday, opensAt: TimeOfDay): void {
    this.schedule.setOpensAt(weekday, opensAt);
  }

  protected setClosesAt(weekday: Weekday, closesAt: TimeOfDay): void {
    this.schedule.setClosesAt(weekday, closesAt);
  }

  protected replicate(weekday: Weekday): void {
    this.schedule.replicate(weekday);
  }
}
