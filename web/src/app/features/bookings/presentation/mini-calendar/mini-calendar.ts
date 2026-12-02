import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCalendarModule } from 'ng-zorro-antd/calendar';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { fromIsoDate, toIsoDate } from '../../../../shared/domain/iso-date';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { describeMonth } from '../calendar-format';

@Component({
  selector: 'app-mini-calendar',
  imports: [NzCardModule, NzCalendarModule, NzButtonModule, NzIconModule],
  templateUrl: './mini-calendar.html',
  styleUrl: './mini-calendar.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiniCalendar {
  private readonly state = inject(BookingCalendarState);
  private readonly today = toIsoDate(new Date());

  protected readonly panelDate = linkedSignal(() => fromIsoDate(this.state.selectedDate()));
  protected readonly monthTitle = computed(() => describeMonth(this.panelDate()));
  protected readonly selectedDates = computed(() => this.state.dates());
  protected readonly datesWithBookings = computed(() => new Set(this.state.bookingDates()));

  protected isSelected(date: Date): boolean {
    return this.selectedDates().includes(toIsoDate(date));
  }

  protected isRangeStart(date: Date): boolean {
    return this.selectedDates()[0] === toIsoDate(date);
  }

  protected isRangeEnd(date: Date): boolean {
    return this.selectedDates().at(-1) === toIsoDate(date);
  }

  protected isToday(date: Date): boolean {
    return toIsoDate(date) === this.today;
  }

  protected isOutsideMonth(date: Date): boolean {
    return date.getMonth() !== this.panelDate().getMonth();
  }

  protected hasBookings(date: Date): boolean {
    return this.datesWithBookings().has(toIsoDate(date));
  }

  protected select(date: Date): void {
    this.state.selectDate(toIsoDate(date));
  }

  protected previousMonth(): void {
    this.moveMonth(-1);
  }

  protected nextMonth(): void {
    this.moveMonth(1);
  }

  private moveMonth(months: number): void {
    this.panelDate.update((date) => new Date(date.getFullYear(), date.getMonth() + months, 1));
  }
}
