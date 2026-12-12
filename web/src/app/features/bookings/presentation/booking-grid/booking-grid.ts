import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IsoDate, toIsoDate, weekdayOfIso } from '../../../../shared/domain/iso-date';
import { formatHour } from '../../../../shared/ui/format-hour';
import { WEEKDAY_SHORT_LABELS } from '../../../../shared/ui/weekday-labels';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { NewBookingState } from '../../application/new-booking-state';
import { bookableHours } from '../../domain/bookable-hours';
import { Booking } from '../../domain/booking';
import { positionOf } from '../../domain/booking-position';
import { Court } from '../../domain/court';
import { ClosedPart, closedParts } from '../../domain/hour-range';
import { layoutOverlaps } from '../../domain/overlap-layout';
import { BlockLayout, BookingBlock } from '../booking-block/booking-block';
import { courtColor } from '../booking-format';

interface GridBlock {
  readonly booking: Booking;
  readonly court: Court;
  readonly layout: BlockLayout;
}

interface GridColumn {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  readonly color: string | null;
  readonly isToday: boolean;
  readonly closed: readonly ClosedPart[];
  readonly blocks: readonly GridBlock[];
  readonly date: IsoDate;
  readonly courtId: string | null;
  readonly slots: readonly number[];
}

const HOUR_HEIGHT = 56;
const DAY_NUMBER_START = 8;

@Component({
  selector: 'app-booking-grid',
  imports: [BookingBlock],
  templateUrl: './booking-grid.html',
  styleUrl: './booking-grid.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingGrid {
  protected readonly state = inject(BookingCalendarState);
  private readonly newBooking = inject(NewBookingState);

  private readonly today = toIsoDate(new Date());
  private readonly courtsById = computed(
    () => new Map(this.state.courts.map((court) => [court.id, court])),
  );

  protected readonly hourHeight = HOUR_HEIGHT;
  protected readonly hours = computed(() => {
    const { startHour, endHour } = this.state.hourRange();
    return Array.from({ length: endHour - startHour }, (_, offset) => startHour + offset);
  });
  protected readonly bodyHeight = computed(() => this.hours().length * HOUR_HEIGHT);
  protected readonly columns = computed<GridColumn[]>(() =>
    this.state.mode() === 'week' ? this.weekColumns() : this.courtColumns(),
  );

  protected readonly formatHour = formatHour;

  protected open(booking: Booking): void {
    this.state.openBooking(booking);
  }

  protected book(column: GridColumn, hour: number): void {
    void this.newBooking.open({ date: column.date, courtId: column.courtId, hour });
  }

  private weekColumns(): GridColumn[] {
    return this.state.dates().map((date) => ({
      key: date,
      title: WEEKDAY_SHORT_LABELS[weekdayOfIso(date)],
      subtitle: String(Number(date.slice(DAY_NUMBER_START))),
      color: null,
      isToday: date === this.today,
      closed: this.closedOn(date),
      date,
      courtId: null,
      slots: this.slotsOn(date),
      blocks: this.blocksOf(
        this.state.visibleBookings().filter((booking) => booking.date === date),
      ),
    }));
  }

  private courtColumns(): GridColumn[] {
    const closed = this.closedOn(this.state.selectedDate());
    return this.state.visibleCourts().map((court) => ({
      key: court.id,
      title: court.name,
      subtitle: court.category,
      color: courtColor(court),
      isToday: false,
      closed,
      date: this.state.selectedDate(),
      courtId: court.id,
      slots: this.slotsOn(this.state.selectedDate()),
      blocks: this.blocksOf(
        this.state.visibleBookings().filter((booking) => booking.courtId === court.id),
      ),
    }));
  }

  private closedOn(date: IsoDate): ClosedPart[] {
    return closedParts(this.scheduleOn(date), this.state.hourRange());
  }

  private slotsOn(date: IsoDate): number[] {
    const day = { date, schedule: this.scheduleOn(date) };
    return bookableHours(day, this.state.hourRange(), new Date());
  }

  private scheduleOn(date: IsoDate) {
    const weekday = weekdayOfIso(date);
    return this.state.schedule().find((candidate) => candidate.weekday === weekday);
  }

  private blocksOf(bookings: readonly Booking[]): GridBlock[] {
    const range = this.state.hourRange();
    return layoutOverlaps(bookings).flatMap(({ item, lane, laneCount }) => {
      const court = this.courtsById().get(item.courtId);
      if (!court) {
        return [];
      }
      const { topPercent, heightPercent } = positionOf(item, range);
      return [{ booking: item, court, layout: { topPercent, heightPercent, lane, laneCount } }];
    });
  }
}
