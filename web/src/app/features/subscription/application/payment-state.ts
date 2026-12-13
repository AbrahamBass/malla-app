import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Charge } from '../domain/charge';
import { hasPaymentLanded } from '../domain/subscription-rules';
import { StartCharge } from './start-charge';
import { SubscriptionState } from './subscription-state';
import { VerifyPayment } from './verify-payment';

export const POLL_INTERVAL_MS = 15_000;

export type PaymentOutcome = 'idle' | 'paid' | 'pending';

@Injectable()
export class PaymentState {
  private readonly startCharge = inject(StartCharge);
  private readonly verifyPayment = inject(VerifyPayment);
  private readonly subscriptionState = inject(SubscriptionState);
  private readonly currentCharge = signal<Charge | null>(null);
  private readonly requesting = signal(false);
  private readonly verifying = signal(false);
  private readonly failureCode = signal<string | null>(null);
  private readonly currentOutcome = signal<PaymentOutcome>('idle');
  private timer: ReturnType<typeof setInterval> | null = null;
  private isChecking = false;

  readonly charge = this.currentCharge.asReadonly();
  readonly isRequesting = this.requesting.asReadonly();
  readonly isVerifying = this.verifying.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly outcome = this.currentOutcome.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopPolling());
  }

  async requestCharge(): Promise<void> {
    this.requesting.set(true);
    this.failureCode.set(null);
    try {
      this.currentCharge.set(await this.startCharge.execute());
    } catch (error) {
      this.failureCode.set(toCode(error));
    } finally {
      this.requesting.set(false);
    }
  }

  async verify(): Promise<void> {
    this.verifying.set(true);
    this.failureCode.set(null);
    try {
      const isPaid = await this.check();
      this.currentOutcome.set(isPaid ? 'paid' : 'pending');
    } catch (error) {
      this.failureCode.set(toCode(error));
    } finally {
      this.verifying.set(false);
    }
  }

  startPolling(): void {
    this.stopPolling();
    this.timer = setInterval(() => void this.pollQuietly(), POLL_INTERVAL_MS);
  }

  stopPolling(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async pollQuietly(): Promise<void> {
    if (this.isChecking) {
      return;
    }
    if (await this.checkQuietly()) {
      this.currentOutcome.set('paid');
    }
  }

  private async checkQuietly(): Promise<boolean> {
    try {
      return await this.check();
    } catch {
      return false;
    }
  }

  private async check(): Promise<boolean> {
    this.isChecking = true;
    try {
      return await this.applyVerification();
    } finally {
      this.isChecking = false;
    }
  }

  private async applyVerification(): Promise<boolean> {
    const before = this.subscriptionState.subscription();
    const after = await this.verifyPayment.execute();
    this.subscriptionState.apply(after);
    const isPaid = hasPaymentLanded(before, after);
    if (isPaid) {
      this.stopPolling();
      this.currentCharge.set(null);
    }
    return isPaid;
  }
}

function toCode(error: unknown): string {
  return error instanceof RejectedChangeError ? error.code : 'UNKNOWN';
}
