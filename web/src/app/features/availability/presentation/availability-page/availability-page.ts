import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { ExceptionsState } from '../../application/exceptions-state';
import { WeeklyScheduleState } from '../../application/weekly-schedule-state';
import { ExceptionsCard } from '../exceptions-card/exceptions-card';
import { WeeklyScheduleCard } from '../weekly-schedule-card/weekly-schedule-card';

@Component({
  selector: 'app-availability-page',
  imports: [NzGridModule, WeeklyScheduleCard, ExceptionsCard],
  templateUrl: './availability-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvailabilityPage {
  constructor() {
    void inject(WeeklyScheduleState).load();
    void inject(ExceptionsState).load();
  }
}
