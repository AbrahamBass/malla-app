import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { formatPrice } from '../../../../shared/ui/format-price';
import { canCancelSeat, ClassSeat, ClassSession, seatsTaken } from '../../domain/class-session';
import {
  formatHourRange,
  KIND_LABELS,
  SEAT_STATUS_APPEARANCE,
  SESSION_STATUS_APPEARANCE,
} from '../class-labels';

export interface SeatCancellation {
  readonly session: ClassSession;
  readonly seat: ClassSeat;
}

@Component({
  selector: 'app-class-session-card',
  imports: [NzButtonModule, NzTagModule],
  templateUrl: './class-session-card.html',
  styleUrl: './class-session-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassSessionCard {
  readonly session = input.required<ClassSession>();
  readonly isBusy = input(false);
  readonly seatCancelled = output<SeatCancellation>();
  readonly sessionCancelled = output<ClassSession>();

  protected readonly kindLabels = KIND_LABELS;
  protected readonly seatAppearance = SEAT_STATUS_APPEARANCE;
  protected readonly formatPrice = formatPrice;
  protected readonly hours = computed(() =>
    formatHourRange(this.session().startHour, this.session().endHour),
  );
  protected readonly status = computed(() => SESSION_STATUS_APPEARANCE[this.session().status]);
  protected readonly taken = computed(() => seatsTaken(this.session()));
  protected readonly isOpen = computed(() => this.session().status === 'open');

  protected canCancel(seat: ClassSeat): boolean {
    return canCancelSeat(this.session(), seat);
  }
}
