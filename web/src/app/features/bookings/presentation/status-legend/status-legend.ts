import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzCardModule } from 'ng-zorro-antd/card';
import { BOOKING_STATUSES } from '../../domain/booking';
import { CLASS_LABEL, STATUS_LABELS } from '../booking-format';

@Component({
  selector: 'app-status-legend',
  imports: [NzCardModule],
  templateUrl: './status-legend.html',
  styleUrl: './status-legend.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusLegend {
  protected readonly statuses = BOOKING_STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly classLabel = CLASS_LABEL;
}
