import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { BookingStatus } from '../../domain/booking';
import { STATUS_LABELS } from '../booking-format';
import { STATUS_APPEARANCE } from '../status-appearance';

@Component({
  selector: 'app-booking-status-tag',
  imports: [NzIconModule, NzTagModule],
  templateUrl: './booking-status-tag.html',
  styleUrl: './booking-status-tag.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingStatusTag {
  readonly status = input.required<BookingStatus>();

  protected readonly label = computed(() => STATUS_LABELS[this.status()]);
  protected readonly appearance = computed(() => STATUS_APPEARANCE[this.status()]);
}
