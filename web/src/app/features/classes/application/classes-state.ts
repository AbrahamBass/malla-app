import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassSession } from '../domain/class-session';
import { groupByDay, shiftWeek, weekRangeOf } from '../domain/class-week';
import { CancelClassSession } from './cancel-class-session';
import { CancelEnrollment } from './cancel-enrollment';
import { INITIAL_CLASS_DATE } from './initial-class-date';
import { ListClassSessions } from './list-class-sessions';

@Injectable()
export class ClassesState {
  private readonly listSessions = inject(ListClassSessions);
  private readonly cancelEnrollment = inject(CancelEnrollment);
  private readonly cancelClassSession = inject(CancelClassSession);
  private readonly today = inject(INITIAL_CLASS_DATE);
  private readonly selected = signal<IsoDate>(this.today);
  private readonly list = signal<readonly ClassSession[]>([]);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly changing = signal(false);
  private readonly failureCode = signal<string | null>(null);
  private latestRequest = 0;

  readonly selectedDate = this.selected.asReadonly();
  readonly sessions = this.list.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();
  readonly isChanging = this.changing.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly range = computed(() => weekRangeOf(this.selected()));
  readonly days = computed(() => groupByDay(this.list()));
  readonly isCurrentWeek = computed(() => this.range().from === weekRangeOf(this.today).from);

  async load(): Promise<void> {
    const request = ++this.latestRequest;
    this.loading.set(true);
    this.failed.set(false);
    try {
      const sessions = await this.listSessions.execute(this.range());
      if (request === this.latestRequest) {
        this.list.set(sessions);
      }
    } catch {
      if (request === this.latestRequest) {
        this.failed.set(true);
      }
    } finally {
      if (request === this.latestRequest) {
        this.loading.set(false);
      }
    }
  }

  showPreviousWeek(): Promise<void> {
    this.selected.update((date) => shiftWeek(date, -1));
    return this.load();
  }

  showNextWeek(): Promise<void> {
    this.selected.update((date) => shiftWeek(date, 1));
    return this.load();
  }

  showCurrentWeek(): Promise<void> {
    this.selected.set(this.today);
    return this.load();
  }

  cancelSeat(seatId: string): Promise<boolean> {
    return this.change(() => this.cancelEnrollment.execute(seatId));
  }

  cancelSession(sessionId: string): Promise<boolean> {
    return this.change(() => this.cancelClassSession.execute(sessionId));
  }

  clearFailure(): void {
    this.failureCode.set(null);
  }

  private async change(action: () => Promise<void>): Promise<boolean> {
    this.changing.set(true);
    this.failureCode.set(null);
    try {
      await action();
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.changing.set(false);
    }
    await this.load();
    return true;
  }
}
