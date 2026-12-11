import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { OpeningHours } from '../../../core/opening-hours';
import { IsoDate, toIsoDate } from '../../../shared/domain/iso-date';
import { Booking } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { datesWithBookings, filterBookings } from '../domain/booking-filters';
import { BookingRepository } from '../domain/booking-repository';
import { BookingWindow, bookingWindow, isInWindow } from '../domain/booking-window';
import { CalendarMode } from '../domain/calendar-mode';
import { visibleHourRange } from '../domain/hour-range';
import { shiftSelection, ShiftDirection, visibleDates } from '../domain/visible-dates';
import { INITIAL_BOOKINGS, INITIAL_COURTS } from './initial-calendar';

@Injectable()
export class BookingCalendarState {
  private readonly openingHours = inject(OpeningHours);
  private readonly repository = inject(BookingRepository);
  private readonly courtsState = signal(inject(INITIAL_COURTS));
  private readonly bookingsState = signal(inject(INITIAL_BOOKINGS));
  private readonly failureCode = signal<string | null>(null);
  private loadedWindow: BookingWindow | null = null;

  private readonly modeState = signal<CalendarMode>('week');
  private readonly selectedDateState = signal<IsoDate>(toIsoDate(new Date()));
  private readonly courtIdsState = signal<readonly string[]>(
    this.courtsState().map((court) => court.id),
  );
  private readonly openedBookingState = signal<Booking | null>(null);

  readonly failure = this.failureCode.asReadonly();

  readonly mode = this.modeState.asReadonly();
  readonly selectedDate = this.selectedDateState.asReadonly();
  readonly visibleCourtIds = this.courtIdsState.asReadonly();
  readonly openedBooking = this.openedBookingState.asReadonly();

  readonly schedule = this.openingHours.week;
  readonly dates = computed(() => visibleDates(this.mode(), this.selectedDate()));
  readonly hourRange = computed(() => visibleHourRange(this.schedule()));
  readonly visibleCourts = computed(() =>
    this.courts.filter((court) => this.visibleCourtIds().includes(court.id)),
  );
  readonly allCourtsVisible = computed(() => this.visibleCourtIds().length === this.courts.length);
  readonly visibleBookings = computed(() =>
    filterBookings(this.bookings, this.dates(), this.visibleCourtIds()),
  );
  readonly bookingDates = computed(() => datesWithBookings(this.bookings, this.visibleCourtIds()));

  get courts() {
    return this.courtsState();
  }

  get bookings() {
    return this.bookingsState();
  }

  async load(): Promise<void> {
    await this.attempt(async () => {
      const [courts] = await Promise.all([this.repository.listCourts(), this.openingHours.load()]);
      this.courtsState.set(courts);
      this.showAllCourts();
    });
    await this.refresh();
  }

  refresh(): Promise<void> {
    const window = bookingWindow(this.selectedDate());
    this.loadedWindow = window;
    return this.attempt(async () => {
      const bookings = await this.repository.list(window);
      if (this.loadedWindow === window) {
        this.bookingsState.set(bookings);
      }
    });
  }

  async changeOpenedBooking(status: StatusChange): Promise<void> {
    const booking = this.openedBooking();
    if (!booking) {
      return;
    }
    this.closeBooking();
    await this.attempt(() => this.repository.changeStatus(booking.id, status));
    if (!this.failure()) {
      await this.refresh();
    }
  }

  setMode(mode: CalendarMode): void {
    this.modeState.set(mode);
  }

  selectDate(date: IsoDate): void {
    this.selectedDateState.set(date);
    this.refreshIfOutsideWindow();
  }

  goToToday(): void {
    this.selectDate(toIsoDate(new Date()));
  }

  shift(direction: ShiftDirection): void {
    this.selectDate(shiftSelection(this.mode(), this.selectedDate(), direction));
  }

  toggleCourt(courtId: string): void {
    this.courtIdsState.update((ids) =>
      ids.includes(courtId)
        ? ids.filter((id) => id !== courtId)
        : this.courts.map((court) => court.id).filter((id) => id === courtId || ids.includes(id)),
    );
  }

  showAllCourts(): void {
    this.courtIdsState.set(this.courts.map((court) => court.id));
  }

  showOnlyCourt(courtId: string): void {
    this.courtIdsState.set([courtId]);
  }

  hideAllCourts(): void {
    this.courtIdsState.set([]);
  }

  openBooking(booking: Booking): void {
    this.openedBookingState.set(booking);
  }

  closeBooking(): void {
    this.openedBookingState.set(null);
  }

  private refreshIfOutsideWindow(): void {
    if (this.loadedWindow && !isInWindow(this.selectedDate(), this.loadedWindow)) {
      void this.refresh();
    }
  }

  private async attempt(action: () => Promise<void>): Promise<void> {
    this.failureCode.set(null);
    try {
      await action();
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
    }
  }
}
