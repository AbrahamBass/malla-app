import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { fromIsoDate } from '../../../../shared/domain/iso-date';
import { formatPrice } from '../../../../shared/ui/format-price';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { courtColor, describeTimes, STATUS_LABELS } from '../booking-format';

@Component({
  selector: 'app-booking-detail',
  imports: [DatePipe, NzModalModule, NzDescriptionsModule, NzTagModule],
  templateUrl: './booking-detail.html',
  styleUrl: './booking-detail.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingDetail {
  protected readonly state = inject(BookingCalendarState);

  protected readonly booking = this.state.openedBooking;
  protected readonly court = computed(() =>
    this.state.courts.find((court) => court.id === this.booking()?.courtId),
  );
  protected readonly courtColor = computed(() => {
    const court = this.court();
    return court ? courtColor(court) : null;
  });
  protected readonly date = computed(() => {
    const booking = this.booking();
    return booking ? fromIsoDate(booking.date) : null;
  });
  protected readonly times = computed(() => {
    const booking = this.booking();
    return booking ? describeTimes(booking) : '';
  });
  protected readonly total = computed(() => {
    const booking = this.booking();
    return booking ? formatPrice(booking.total) : '';
  });
  protected readonly statusLabel = computed(() => {
    const booking = this.booking();
    return booking ? STATUS_LABELS[booking.status] : '';
  });

  protected close(): void {
    this.state.closeBooking();
  }
}
