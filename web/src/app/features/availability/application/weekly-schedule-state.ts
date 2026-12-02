import { inject, Injectable, signal } from '@angular/core';
import { OpeningHours } from '../../../core/opening-hours';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { Weekday } from '../../../shared/domain/weekday';
import { updateDay } from '../domain/day-schedule';
import { replicateDay } from '../domain/replicate-day';
import { INITIAL_WEEK_SCHEDULE } from './initial-week';

@Injectable({ providedIn: 'root' })
export class WeeklyScheduleState implements OpeningHours {
  private readonly weekState = signal<readonly DaySchedule[]>(inject(INITIAL_WEEK_SCHEDULE));

  readonly week = this.weekState.asReadonly();

  setActive(weekday: Weekday, isActive: boolean): void {
    this.weekState.update((week) => updateDay(week, weekday, { isActive }));
  }

  setOpensAt(weekday: Weekday, opensAt: TimeOfDay): void {
    this.weekState.update((week) => updateDay(week, weekday, { opensAt }));
  }

  setClosesAt(weekday: Weekday, closesAt: TimeOfDay): void {
    this.weekState.update((week) => updateDay(week, weekday, { closesAt }));
  }

  replicate(weekday: Weekday): void {
    this.weekState.update((week) => replicateDay(week, weekday));
  }
}
