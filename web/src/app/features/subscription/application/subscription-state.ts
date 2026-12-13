import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Session } from '../../../core/session/session';
import { SubscriptionNotice } from '../../../core/subscription-notice';
import { Subscription } from '../domain/subscription';
import { findNotice, isRestricted } from '../domain/subscription-rules';
import { LoadSubscription } from './load-subscription';

@Injectable({ providedIn: 'root' })
export class SubscriptionState implements SubscriptionNotice {
  private readonly loadSubscription = inject(LoadSubscription);
  private readonly session = inject(Session);
  private readonly current = signal<Subscription | null>(null);
  private readonly loading = signal(false);
  private readonly failed = signal(false);

  readonly subscription = this.current.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();
  readonly notice = computed(() => {
    const subscription = this.current();
    return subscription ? findNotice(subscription) : null;
  });
  readonly isBlocked = computed(() => {
    const subscription = this.current();
    return subscription !== null && isRestricted(subscription);
  });

  constructor() {
    effect(() => {
      if (this.session.user() === null) {
        this.current.set(null);
      }
    });
  }

  async refresh(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      this.current.set(await this.loadSubscription.execute());
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  apply(subscription: Subscription): void {
    this.current.set(subscription);
  }
}
