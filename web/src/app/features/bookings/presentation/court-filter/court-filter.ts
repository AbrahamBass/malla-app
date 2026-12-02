import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { Court } from '../../domain/court';
import { courtColor } from '../booking-format';

@Component({
  selector: 'app-court-filter',
  imports: [NzCardModule, NzCheckboxModule, NzButtonModule],
  templateUrl: './court-filter.html',
  styleUrl: './court-filter.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourtFilter {
  protected readonly state = inject(BookingCalendarState);

  protected readonly isPartial = computed(
    () => this.state.visibleCourtIds().length > 0 && !this.state.allCourtsVisible(),
  );

  protected isVisible(court: Court): boolean {
    return this.state.visibleCourtIds().includes(court.id);
  }

  protected colorOf(court: Court): string {
    return courtColor(court);
  }

  protected toggleAll(isChecked: boolean): void {
    if (isChecked) {
      this.state.showAllCourts();
      return;
    }
    this.state.hideAllCourts();
  }
}
