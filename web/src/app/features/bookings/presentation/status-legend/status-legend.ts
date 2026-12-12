import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzCardModule } from 'ng-zorro-antd/card';
import { BOOKING_STATUSES } from '../../domain/booking';
import { BookingStatusTag } from '../booking-status-tag/booking-status-tag';

@Component({
  selector: 'app-status-legend',
  imports: [NzCardModule, BookingStatusTag],
  templateUrl: './status-legend.html',
  styleUrl: './status-legend.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusLegend {
  protected readonly statuses = BOOKING_STATUSES;
}
