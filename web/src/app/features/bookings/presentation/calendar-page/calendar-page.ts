import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { BookingDetail } from '../booking-detail/booking-detail';
import { CalendarBoard } from '../calendar-board/calendar-board';
import { CourtFilter } from '../court-filter/court-filter';
import { MiniCalendar } from '../mini-calendar/mini-calendar';
import { StatusLegend } from '../status-legend/status-legend';

@Component({
  selector: 'app-calendar-page',
  imports: [NzGridModule, MiniCalendar, CourtFilter, StatusLegend, CalendarBoard, BookingDetail],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarPage {}
