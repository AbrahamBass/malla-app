import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { formatPrice } from '../../../../shared/ui/format-price';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { BookingDetailState } from '../../application/booking-detail-state';
import { availableChanges, canFinish, StatusChange } from '../../domain/booking-actions';
import { PaymentMethod } from '../../domain/booking-payment';
import { canPay, maxPayable, minPayable } from '../../domain/booking-payments';
import { CLASS_LABEL, courtColor, describeTimes } from '../booking-format';
import { formatMoneyInput, parseMoneyInput } from '../money-input';
import { BookingStatusTag } from '../booking-status-tag/booking-status-tag';
import { DateCard } from '../date-card/date-card';
import { PaymentMethodPicker } from '../payment-method-picker/payment-method-picker';
import {
  METHOD_APPEARANCE,
  PAYMENT_METHOD_OPTIONS,
} from '../payment-method-picker/payment-options';
import { PaymentQr } from '../payment-qr/payment-qr';
import { PAYMENT_STATUS_APPEARANCE } from './payment-labels';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { STATUS_ACTIONS } from './status-actions';

const COMPLETE_PERCENT = 100;

@Component({
  selector: 'app-booking-detail',
  imports: [
    FormsModule,
    NzAlertModule,
    NzButtonModule,
    NzIconModule,
    NzInputNumberModule,
    NzModalModule,
    NzProgressModule,
    NzSkeletonModule,
    NzTagModule,
    BookingStatusTag,
    DateCard,
    PaymentMethodPicker,
    PaymentQr,
  ],
  templateUrl: './booking-detail.html',
  styleUrl: './booking-detail.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingDetail {
  private readonly calendar = inject(BookingCalendarState);
  protected readonly state = inject(BookingDetailState);
  private readonly confirmation = inject(ConfirmDialog);

  protected readonly classLabel = CLASS_LABEL;
  protected readonly formatPrice = formatPrice;
  protected readonly formatMoney = formatMoneyInput;
  protected readonly parseMoney = parseMoneyInput;
  protected readonly methodOptions = PAYMENT_METHOD_OPTIONS;
  protected readonly methodAppearance = METHOD_APPEARANCE;
  protected readonly paymentStatus = PAYMENT_STATUS_APPEARANCE;
  protected readonly booking = this.calendar.openedBooking;
  protected readonly detail = this.state.detail;
  protected readonly charge = computed(() => {
    const created = this.state.newCharge();
    return created?.status === 'pending' ? created : null;
  });

  protected readonly isClass = computed(() => this.booking()?.isClass ?? false);
  protected readonly view = computed(() => this.detail() ?? this.booking());
  protected readonly court = computed(() =>
    this.calendar.courts.find((court) => court.id === this.view()?.courtId),
  );
  protected readonly courtColor = computed(() => {
    const court = this.court();
    return court ? courtColor(court) : null;
  });
  protected readonly times = computed(() => {
    const view = this.view();
    return view ? describeTimes(view) : '';
  });

  protected readonly paidPercent = computed(() => {
    const detail = this.detail();
    if (!detail || detail.total === 0) {
      return 0;
    }
    return Math.floor((detail.paidAmount / detail.total) * COMPLETE_PERCENT);
  });
  protected readonly isFullyPaid = computed(() => this.detail()?.pendingAmount === 0);
  protected readonly totalLabel = computed(() => formatPrice(this.detail()?.total ?? 0));
  protected readonly paidLabel = computed(() => formatPrice(this.detail()?.paidAmount ?? 0));
  protected readonly pendingLabel = computed(() => formatPrice(this.detail()?.pendingAmount ?? 0));

  protected readonly canPay = computed(() => {
    const detail = this.detail();
    return detail !== null && !this.isClass() && canPay(detail);
  });
  protected readonly maxAmount = computed(() => {
    const detail = this.detail();
    return detail ? maxPayable(detail, new Date()) : 0;
  });
  protected readonly maxAmountLabel = computed(() => formatPrice(this.maxAmount()));
  protected readonly hasOpenCharge = computed(
    () => this.maxAmount() < (this.detail()?.pendingAmount ?? 0),
  );
  protected readonly method = linkedSignal<PaymentMethod>(() => {
    this.booking()?.id;
    return 'cash';
  });
  protected readonly amount = linkedSignal<number | null>(() => this.maxAmount());
  protected readonly amountError = computed(() => {
    const amount = this.amount();
    if (amount === null) {
      return null;
    }
    if (amount > this.maxAmount()) {
      return `No puede superar el saldo disponible (${this.maxAmountLabel()}).`;
    }
    if (amount < minPayable(this.method())) {
      return `La transferencia debe ser de mínimo ${formatPrice(minPayable('transfer'))}.`;
    }
    return null;
  });
  protected readonly canSubmit = computed(
    () =>
      this.amount() !== null &&
      this.amountError() === null &&
      this.maxAmount() > 0 &&
      !this.state.isSaving(),
  );
  protected readonly submitLabel = computed(() =>
    this.method() === 'transfer' ? 'Generar QR' : 'Registrar pago',
  );
  protected readonly expandedQrId = linkedSignal<string | null>(() => {
    this.booking()?.id;
    return null;
  });

  protected readonly actions = computed(() => {
    const view = this.view();
    const changes = view && !this.isClass() ? availableChanges(view, new Date()) : [];
    return changes.map((status) => ({
      status,
      ...STATUS_ACTIONS[status],
      isDisabled: this.isActionDisabled(status),
    }));
  });
  protected readonly secondaryActions = computed(() =>
    this.actions().filter((action) => !action.isPrimary),
  );
  protected readonly primaryActions = computed(() =>
    this.actions().filter((action) => action.isPrimary),
  );
  protected readonly finishHint = computed(() => {
    const detail = this.detail();
    const isFinishing = this.actions().some((action) => action.status === 'completed');
    if (!detail || !isFinishing || detail.pendingAmount === 0) {
      return null;
    }
    return `Faltan ${formatPrice(detail.pendingAmount)} por pagar para finalizar.`;
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  protected async ask(status: StatusChange): Promise<void> {
    const { question, message, confirmLabel, tone } = STATUS_ACTIONS[status];
    const isConfirmed = await this.confirmation.confirm({
      title: question,
      message,
      confirmLabel,
      tone,
    });
    if (isConfirmed) {
      await this.state.changeStatus(status);
    }
  }

  protected submitPayment(): void {
    const amount = this.amount();
    if (this.canSubmit() && amount !== null) {
      void this.state.addPayment({ method: this.method(), amount });
    }
  }

  protected toggleQr(paymentId: string): void {
    this.expandedQrId.update((current) => (current === paymentId ? null : paymentId));
  }

  protected close(): void {
    this.calendar.closeBooking();
  }

  private isActionDisabled(status: StatusChange): boolean {
    const detail = this.detail();
    if (this.state.isSaving()) {
      return true;
    }
    return status === 'completed' && (!detail || !canFinish(detail, new Date()));
  }
}
