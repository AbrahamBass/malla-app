import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IsoDate, toIsoDate, weekdayOfIso } from '../../../../shared/domain/iso-date';
import { WEEKDAY_SHORT_LABELS } from '../../../../shared/ui/weekday-labels';
import { BookingCalendarState } from '../../application/booking-calendar-state';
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

  protected open(booking: Booking): void {
    this.state.openBooking(booking);
  }

  private weekColumns(): GridColumn[] {
    return this.state.dates().map((date) => ({
      key: date,
      title: WEEKDAY_SHORT_LABELS[weekdayOfIso(date)],
      subtitle: String(Number(date.slice(DAY_NUMBER_START))),
      color: null,
      isToday: date === this.today,
      closed: this.closedOn(date),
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
      blocks: this.blocksOf(
        this.state.visibleBookings().filter((booking) => booking.courtId === court.id),
      ),
    }));
  }

  private closedOn(date: IsoDate): ClosedPart[] {
    const weekday = weekdayOfIso(date);
    const day = this.state.schedule().find((candidate) => candidate.weekday === weekday);
    return closedParts(day, this.state.hourRange());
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
