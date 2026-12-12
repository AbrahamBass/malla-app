import { inject, Injectable, Injector, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { OpeningHours } from '../../../core/opening-hours';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { Weekday } from '../../../shared/domain/weekday';
import { Availability, AvailabilityRepository } from '../domain/availability-repository';
import { updateDay } from '../domain/day-schedule';
import { replicateDay } from '../domain/replicate-day';
import { INITIAL_MAX_DAYS_AHEAD } from './initial-max-days-ahead';
import { INITIAL_WEEK_SCHEDULE } from './initial-week';

export type SaveOutcome = { readonly kind: 'saved' } | { readonly kind: 'failed'; code: string };

@Injectable({ providedIn: 'root' })
export class WeeklyScheduleState implements OpeningHours {
  private readonly injector = inject(Injector);
  private readonly weekState = signal<readonly DaySchedule[]>(inject(INITIAL_WEEK_SCHEDULE));
  private readonly daysAhead = signal<number | null>(inject(INITIAL_MAX_DAYS_AHEAD));
  private readonly lastOutcome = signal<SaveOutcome | null>(null);
  private readonly loading = signal(false);

  readonly week = this.weekState.asReadonly();
  readonly maxDaysAhead = this.daysAhead.asReadonly();
  readonly outcome = this.lastOutcome.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  setMaxDaysAhead(maxDaysAhead: number | null): void {
    this.daysAhead.set(maxDaysAhead);
  }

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

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.show(await this.repository().load());
    } catch (error) {
      this.fail(error);
    }
    this.loading.set(false);
  }

  async save(): Promise<void> {
    const maxDaysAhead = this.daysAhead();
    if (maxDaysAhead === null) {
      return;
    }
    this.lastOutcome.set(null);
    try {
      this.show(await this.repository().saveSchedule({ maxDaysAhead, week: this.week() }));
      this.lastOutcome.set({ kind: 'saved' });
    } catch (error) {
      this.fail(error);
    }
  }

  private repository(): AvailabilityRepository {
    return this.injector.get(AvailabilityRepository);
  }

  private show({ week, maxDaysAhead }: Availability): void {
    this.weekState.set(week);
    this.daysAhead.set(maxDaysAhead);
  }

  private fail(error: unknown): void {
    const code = error instanceof RejectedChangeError ? error.code : 'UNKNOWN';
    this.lastOutcome.set({ kind: 'failed', code });
  }
}
