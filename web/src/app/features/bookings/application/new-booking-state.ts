import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { IsoDate } from '../../../shared/domain/iso-date';
import { BookingRepository } from '../domain/booking-repository';
import { CourtHours } from '../domain/free-hours';
import { NewBooking } from '../domain/new-booking';
import { BookingCalendarState } from './booking-calendar-state';

export interface SlotChoice {
  readonly date: IsoDate;
  readonly hour: number;
  readonly courtId: string | null;
}

@Injectable()
export class NewBookingState {
  private readonly repository = inject(BookingRepository);
  private readonly calendar = inject(BookingCalendarState);
  private readonly slotState = signal<SlotChoice | null>(null);
  private readonly courtHoursState = signal<readonly CourtHours[] | null>(null);
  private readonly failureCode = signal<string | null>(null);
  private readonly saving = signal(false);

  readonly slot = this.slotState.asReadonly();
  readonly courtHours = this.courtHoursState.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly isSaving = this.saving.asReadonly();

  async open(slot: SlotChoice): Promise<void> {
    this.slotState.set(slot);
    this.courtHoursState.set(null);
    this.failureCode.set(null);
    try {
      this.courtHoursState.set(await this.repository.freeHours(slot.date));
    } catch (error) {
      this.fail(error);
    }
  }

  close(): void {
    this.slotState.set(null);
  }

  async create(booking: NewBooking): Promise<void> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await this.repository.create(booking);
      this.close();
      await this.calendar.refresh();
    } catch (error) {
      this.fail(error);
    } finally {
      this.saving.set(false);
    }
  }

  private fail(error: unknown): void {
    this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
  }
}
