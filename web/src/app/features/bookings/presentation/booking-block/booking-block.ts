import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Booking } from '../../domain/booking';
import { Court } from '../../domain/court';
import { courtColor, describeBooking, describeTimes } from '../booking-format';

export interface BlockLayout {
  readonly topPercent: number;
  readonly heightPercent: number;
  readonly lane: number;
  readonly laneCount: number;
}

const FULL_PERCENT = 100;

@Component({
  selector: 'app-booking-block',
  templateUrl: './booking-block.html',
  styleUrl: './booking-block.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.top.%]': 'layout().topPercent',
    '[style.height.%]': 'layout().heightPercent',
    '[style.left.%]': 'left()',
    '[style.width.%]': 'width()',
  },
})
export class BookingBlock {
  readonly booking = input.required<Booking>();
  readonly court = input.required<Court>();
  readonly layout = input.required<BlockLayout>();
  readonly showCourt = input(false);
  readonly opened = output<Booking>();

  protected readonly left = computed(
    () => (this.layout().lane / this.layout().laneCount) * FULL_PERCENT,
  );
  protected readonly width = computed(() => FULL_PERCENT / this.layout().laneCount);
  protected readonly color = computed(() => courtColor(this.court()));
  protected readonly times = computed(() => describeTimes(this.booking()));
  protected readonly label = computed(() => describeBooking(this.booking(), this.court()));
  protected readonly statusClass = computed(() => `block--${this.booking().status}`);
}
