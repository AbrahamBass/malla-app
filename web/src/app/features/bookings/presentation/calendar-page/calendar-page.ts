import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { BookingDetail } from '../booking-detail/booking-detail';
import { NewBookingDialog } from '../new-booking-dialog/new-booking-dialog';
import { CalendarBoard } from '../calendar-board/calendar-board';
import { CourtFilter } from '../court-filter/court-filter';
import { MiniCalendar } from '../mini-calendar/mini-calendar';
import { StatusLegend } from '../status-legend/status-legend';

@Component({
  selector: 'app-calendar-page',
  imports: [
    NzGridModule,
    MiniCalendar,
    CourtFilter,
    StatusLegend,
    CalendarBoard,
    BookingDetail,
    NewBookingDialog,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarPage {
  private readonly state = inject(BookingCalendarState);

  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }
}
