import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { StatusChange } from '../domain/booking-actions';
import { BookingDetail } from '../domain/booking-detail';
import { BookingPayment, NewPayment } from '../domain/booking-payment';
import { hasPendingCharge } from '../domain/booking-payments';
import { BookingRepository } from '../domain/booking-repository';
import { BookingCalendarState } from './booking-calendar-state';

export const CHARGE_POLL_INTERVAL_MS = 5000;

@Injectable()
export class BookingDetailState {
  private readonly repository = inject(BookingRepository);
  private readonly calendar = inject(BookingCalendarState);
  private readonly detailState = signal<BookingDetail | null>(null);
  private readonly loading = signal(false);
  private readonly saving = signal(false);
  private readonly failureCode = signal<string | null>(null);
  private readonly chargeState = signal<BookingPayment | null>(null);
  private readonly openedId = computed(() => this.calendar.openedBooking()?.id ?? null);

  readonly detail = this.detailState.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly newCharge = computed(() => {
    const created = this.chargeState();
    const current = this.detail()?.payments.find((payment) => payment.id === created?.id);
    return current ?? created;
  });
  readonly hasPendingCharge = computed(() => {
    const detail = this.detail();
    return detail !== null && hasPendingCharge(detail);
  });

  constructor() {
    effect(() => {
      const id = this.openedId();
      untracked(() => void this.open(id));
    });
    effect((onCleanup) => {
      if (!this.hasPendingCharge()) {
        return;
      }
      const timer = setInterval(() => void this.refresh(), CHARGE_POLL_INTERVAL_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  async refresh(): Promise<void> {
    const id = this.openedId();
    if (!id) {
      return;
    }
    try {
      await this.fetch(id);
    } catch (error) {
      this.fail(id, error);
    }
  }

  retry(): Promise<void> {
    return this.open(this.openedId());
  }

  async addPayment(payment: NewPayment): Promise<void> {
    const id = this.openedId();
    if (!id || this.saving()) {
      return;
    }
    await this.save(async () => {
      const created = await this.repository.addPayment(id, payment);
      this.chargeState.set(created.method === 'transfer' && created.qr ? created : null);
      await this.fetch(id);
      await this.calendar.refresh();
    });
  }

  async changeStatus(status: StatusChange): Promise<void> {
    const id = this.openedId();
    if (!id || this.saving()) {
      return;
    }
    await this.save(async () => {
      await this.repository.changeStatus(id, status);
      this.calendar.closeBooking();
      await this.calendar.refresh();
    });
  }

  dismissCharge(): void {
    this.chargeState.set(null);
  }

  private async open(id: string | null): Promise<void> {
    this.detailState.set(null);
    this.chargeState.set(null);
    this.failureCode.set(null);
    this.loading.set(id !== null);
    if (!id) {
      return;
    }
    await this.refresh();
    if (this.openedId() === id) {
      this.loading.set(false);
    }
  }

  private async fetch(id: string): Promise<void> {
    const detail = await this.repository.detail(id);
    if (this.openedId() === id) {
      this.detailState.set(detail);
    }
  }

  private async save(action: () => Promise<void>): Promise<void> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await action();
    } catch (error) {
      this.fail(this.openedId(), error);
    } finally {
      this.saving.set(false);
    }
  }

  private fail(id: string | null, error: unknown): void {
    if (this.openedId() === id) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
    }
  }
}
