import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { fromIsoDate } from '../../../../shared/domain/iso-date';
import { toTimeOfDay } from '../../../../shared/domain/time-of-day';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { formatPrice } from '../../../../shared/ui/format-price';
import { NewBookingState } from '../../application/new-booking-state';
import { maxDuration, quote } from '../../domain/free-hours';
import { NewBooking } from '../../domain/new-booking';
import { PAYMENT_OPTIONS, PaymentChoice } from './payment-options';

const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

@Component({
  selector: 'app-new-booking-dialog',
  imports: [
    DatePipe,
    FormsModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
  ],
  templateUrl: './new-booking-dialog.html',
  styleUrl: './new-booking-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewBookingDialog {
  protected readonly state = inject(NewBookingState);

  protected readonly paymentOptions = PAYMENT_OPTIONS;
  protected readonly slot = this.state.slot;
  protected readonly date = computed(() => {
    const slot = this.slot();
    return slot ? fromIsoDate(slot.date) : null;
  });
  protected readonly startTime = computed(() =>
    toTimeOfDay({ hours: this.slot()?.hour ?? 0, minutes: 0 }),
  );
  protected readonly courts = computed(() => {
    const hour = this.slot()?.hour ?? 0;
    return (this.state.courtHours() ?? []).filter((court) => maxDuration(court.hours, hour) > 0);
  });
  protected readonly hasNoCourts = computed(
    () => this.state.courtHours() !== null && this.courts().length === 0,
  );
  protected readonly courtId = linkedSignal<string | null>(() => {
    const wanted = this.slot()?.courtId;
    const offered = this.courts();
    return (offered.find((court) => court.courtId === wanted) ?? offered[0])?.courtId ?? null;
  });
  private readonly court = computed(() =>
    this.courts().find((court) => court.courtId === this.courtId()),
  );
  protected readonly durations = computed(() => {
    const longest = maxDuration(this.court()?.hours ?? [], this.slot()?.hour ?? 0);
    return Array.from({ length: longest }, (_, offset) => offset + 1);
  });
  protected readonly duration = linkedSignal(() => {
    this.slot();
    this.courtId();
    return 1;
  });
  private readonly total = computed(() =>
    quote(this.court()?.hours ?? [], this.slot()?.hour ?? 0, this.duration()),
  );
  protected readonly totalLabel = computed(() => formatPrice(this.total()));
  protected readonly customerName = linkedSignal(() => this.resetWithSlot(''));
  protected readonly customerPhone = linkedSignal(() => this.resetWithSlot(''));
  protected readonly method = linkedSignal<PaymentChoice>(() => this.resetWithSlot('pending'));
  protected readonly amount = linkedSignal<number | null>(() => this.total());
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });
  private readonly booking = computed<NewBooking | null>(() => {
    const slot = this.slot();
    const courtId = this.court()?.courtId;
    const customerName = this.customerName().trim();
    const customerPhone = this.customerPhone().trim();
    if (!slot || !courtId || !customerName || !PHONE_PATTERN.test(customerPhone)) {
      return null;
    }
    const endHour = slot.hour + this.duration();
    const method = this.method();
    const amount = this.amount();
    if (method !== 'pending' && !this.isValidAmount(amount)) {
      return null;
    }
    const payment = method !== 'pending' && amount ? { method, amount } : null;
    return {
      courtId,
      date: slot.date,
      startHour: slot.hour,
      endHour,
      customerName,
      customerPhone,
      payment,
    };
  });
  protected readonly canSave = computed(() => this.booking() !== null);

  protected save(): void {
    const booking = this.booking();
    if (booking && !this.state.isSaving()) {
      void this.state.create(booking);
    }
  }

  protected close(): void {
    this.state.close();
  }

  private isValidAmount(amount: number | null): boolean {
    return amount !== null && amount > 0 && amount <= this.total();
  }

  private resetWithSlot<T>(value: T): T {
    this.slot();
    return value;
  }
}
