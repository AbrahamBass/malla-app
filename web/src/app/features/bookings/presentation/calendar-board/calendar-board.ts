import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { CalendarMode } from '../../domain/calendar-mode';
import { BookingGrid } from '../booking-grid/booking-grid';
import { describeVisibleRange } from '../calendar-format';

@Component({
  selector: 'app-calendar-board',
  imports: [
    FormsModule,
    NzCardModule,
    NzSkeletonModule,
    NzButtonModule,
    NzIconModule,
    NzRadioModule,
    BookingGrid,
  ],
  templateUrl: './calendar-board.html',
  styleUrl: './calendar-board.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarBoard {
  protected readonly state = inject(BookingCalendarState);

  protected readonly title = computed(() =>
    describeVisibleRange(this.state.mode(), this.state.dates()),
  );

  protected setMode(mode: CalendarMode): void {
    this.state.setMode(mode);
  }
}
