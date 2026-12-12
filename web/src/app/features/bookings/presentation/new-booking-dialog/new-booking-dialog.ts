import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { toTimeOfDay } from '../../../../shared/domain/time-of-day';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { formatPrice } from '../../../../shared/ui/format-price';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { NewBookingState } from '../../application/new-booking-state';
import { CustomerSummary } from '../../domain/customer';
import { maxDuration, quote } from '../../domain/free-hours';
import { NewBooking } from '../../domain/new-booking';
import { courtColor, describeTimes } from '../booking-format';
import { formatMoneyInput, parseMoneyInput } from '../money-input';
import { initialsOf } from '../customer-format';
import { CustomerSearch } from '../customer-search/customer-search';
import { DateCard } from '../date-card/date-card';
import { PaymentMethodPicker } from '../payment-method-picker/payment-method-picker';
import { PAYMENT_CHOICE_OPTIONS, PaymentChoice } from '../payment-method-picker/payment-options';

const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;
const DIGITS_ONLY = /^[\d\s()+-]+$/;

type CustomerMode = 'search' | 'new';

interface CustomerContact {
  readonly name: string;
  readonly phone: string;
}

@Component({
  selector: 'app-new-booking-dialog',
  imports: [
    FormsModule,
    NzAlertModule,
    NzAvatarModule,
    NzButtonModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    CustomerSearch,
    DateCard,
    PaymentMethodPicker,
  ],
  templateUrl: './new-booking-dialog.html',
  styleUrl: './new-booking-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewBookingDialog {
  private readonly calendar = inject(BookingCalendarState);
  protected readonly state = inject(NewBookingState);

  protected readonly choiceOptions = PAYMENT_CHOICE_OPTIONS;
  protected readonly initialsOf = initialsOf;
  protected readonly formatMoney = formatMoneyInput;
  protected readonly parseMoney = parseMoneyInput;
  protected readonly slot = this.state.slot;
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
  protected readonly selectedCourtColor = computed(() => this.colorOf(this.courtId()));
  protected readonly durations = computed(() => {
    const longest = maxDuration(this.court()?.hours ?? [], this.slot()?.hour ?? 0);
    return Array.from({ length: longest }, (_, offset) => offset + 1);
  });
  protected readonly duration = linkedSignal(() => {
    this.slot();
    this.courtId();
    return 1;
  });
  protected readonly times = computed(() => {
    const hour = this.slot()?.hour ?? 0;
    return describeTimes({
      from: toTimeOfDay({ hours: hour, minutes: 0 }),
      to: toTimeOfDay({ hours: hour + this.duration(), minutes: 0 }),
    });
  });
  protected readonly total = computed(() =>
    quote(this.court()?.hours ?? [], this.slot()?.hour ?? 0, this.duration()),
  );
  protected readonly totalLabel = computed(() => formatPrice(this.total()));

  protected readonly customerMode = linkedSignal<CustomerMode>(() => this.resetWithSlot('search'));
  protected readonly selectedCustomer = linkedSignal<CustomerSummary | null>(() =>
    this.resetWithSlot(null),
  );
  protected readonly newName = linkedSignal(() => this.resetWithSlot(''));
  protected readonly newPhone = linkedSignal(() => this.resetWithSlot(''));
  protected readonly isPhoneInvalid = computed(() => {
    const phone = this.newPhone().trim();
    return phone !== '' && !PHONE_PATTERN.test(phone);
  });
  private readonly customer = computed<CustomerContact | null>(() => {
    const selected = this.selectedCustomer();
    if (selected) {
      return { name: selected.fullName, phone: selected.phone };
    }
    const name = this.newName().trim();
    const phone = this.newPhone().trim();
    const isNewValid = this.customerMode() === 'new' && name !== '' && PHONE_PATTERN.test(phone);
    return isNewValid ? { name, phone } : null;
  });

  protected readonly method = linkedSignal<PaymentChoice>(() => this.resetWithSlot('pending'));
  protected readonly amount = linkedSignal<number | null>(() => this.total());
  protected readonly isAmountTooHigh = computed(() => (this.amount() ?? 0) > this.total());
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });
  private readonly booking = computed<NewBooking | null>(() => {
    const slot = this.slot();
    const courtId = this.court()?.courtId;
    const customer = this.customer();
    if (!slot || !courtId || !customer) {
      return null;
    }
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
      endHour: slot.hour + this.duration(),
      customerName: customer.name,
      customerPhone: customer.phone,
      payment,
    };
  });
  protected readonly canSave = computed(() => this.booking() !== null);

  protected colorOf(courtId: string | null): string | null {
    const court = this.calendar.courts.find((candidate) => candidate.id === courtId);
    return court ? courtColor(court) : null;
  }

  protected selectCustomer(customer: CustomerSummary): void {
    this.selectedCustomer.set(customer);
  }

  protected changeCustomer(): void {
    this.selectedCustomer.set(null);
  }

  protected startNewCustomer(term: string): void {
    const isPhone = term !== '' && DIGITS_ONLY.test(term);
    this.newName.set(isPhone ? '' : term);
    this.newPhone.set(isPhone ? term : '');
    this.customerMode.set('new');
  }

  protected backToSearch(): void {
    this.customerMode.set('search');
  }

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
