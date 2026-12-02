import { computed, inject, Injectable, signal } from '@angular/core';
import { OpeningHours } from '../../../core/opening-hours';
import { IsoDate, toIsoDate } from '../../../shared/domain/iso-date';
import { Booking } from '../domain/booking';
import { datesWithBookings, filterBookings } from '../domain/booking-filters';
import { CalendarMode } from '../domain/calendar-mode';
import { visibleHourRange } from '../domain/hour-range';
import { shiftSelection, ShiftDirection, visibleDates } from '../domain/visible-dates';
import { INITIAL_BOOKINGS, INITIAL_COURTS } from './sample-data';

@Injectable()
export class BookingCalendarState {
  private readonly openingHours = inject(OpeningHours);

  private readonly modeState = signal<CalendarMode>('week');
  private readonly selectedDateState = signal<IsoDate>(toIsoDate(new Date()));
  private readonly courtIdsState = signal<readonly string[]>(
    inject(INITIAL_COURTS).map((court) => court.id),
  );
  private readonly openedBookingState = signal<Booking | null>(null);

  readonly courts = inject(INITIAL_COURTS);
  readonly bookings = inject(INITIAL_BOOKINGS);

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

  setMode(mode: CalendarMode): void {
    this.modeState.set(mode);
  }

  selectDate(date: IsoDate): void {
    this.selectedDateState.set(date);
  }

  goToToday(): void {
    this.selectedDateState.set(toIsoDate(new Date()));
  }

  shift(direction: ShiftDirection): void {
    this.selectedDateState.update((date) => shiftSelection(this.mode(), date, direction));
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
}
