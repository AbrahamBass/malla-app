import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { BusinessDetail } from '../domain/business-detail';
import { ManualPayment } from '../domain/new-business';
import { ExtendTrial } from './extend-trial';
import { GetBusiness } from './get-business';
import { HideListing } from './hide-listing';
import { ReactivateBusiness } from './reactivate-business';
import { RegisterManualPayment } from './register-manual-payment';
import { ShowListing } from './show-listing';
import { SuspendBusiness } from './suspend-business';

@Injectable()
export class BusinessDetailState {
  private readonly getBusiness = inject(GetBusiness);
  private readonly extend = inject(ExtendTrial);
  private readonly suspendBusiness = inject(SuspendBusiness);
  private readonly reactivateBusiness = inject(ReactivateBusiness);
  private readonly registerPayment = inject(RegisterManualPayment);
  private readonly hideBusinessListing = inject(HideListing);
  private readonly showBusinessListing = inject(ShowListing);
  private readonly current = signal<BusinessDetail | null>(null);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly working = signal(false);
  private readonly failureCode = signal<string | null>(null);

  readonly detail = this.current.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();
  readonly isWorking = this.working.asReadonly();
  readonly failure = this.failureCode.asReadonly();

  async load(id: string): Promise<void> {
    this.current.set(null);
    this.loading.set(true);
    this.failed.set(false);
    try {
      this.current.set(await this.getBusiness.execute(id));
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  extendTrial(days: number): Promise<boolean> {
    return this.apply((id) => this.extend.execute(id, days));
  }

  suspend(): Promise<boolean> {
    return this.apply((id) => this.suspendBusiness.execute(id));
  }

  reactivate(): Promise<boolean> {
    return this.apply((id) => this.reactivateBusiness.execute(id));
  }

  hideListing(): Promise<boolean> {
    return this.apply((id) => this.hideBusinessListing.execute(id));
  }

  showListing(): Promise<boolean> {
    return this.apply((id) => this.showBusinessListing.execute(id));
  }

  recordPayment(payment: ManualPayment): Promise<boolean> {
    return this.apply((id) => this.registerPayment.execute(id, payment));
  }

  clearFailure(): void {
    this.failureCode.set(null);
  }

  private async apply(change: (id: string) => Promise<BusinessDetail>): Promise<boolean> {
    const detail = this.current();
    if (detail === null) {
      return false;
    }
    this.working.set(true);
    this.failureCode.set(null);
    try {
      this.current.set(await change(detail.business.id));
      return true;
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.working.set(false);
    }
  }
}
