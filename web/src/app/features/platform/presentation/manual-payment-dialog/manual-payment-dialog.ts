import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { BusinessDetailState } from '../../application/business-detail-state';
import { Business } from '../../domain/business';
import { isValidPaymentAmount, MAX_PAYMENT_NOTE_LENGTH } from '../../domain/business-rules';
import { ManualPayment } from '../../domain/new-business';
import { describePlatformFailure } from '../platform-labels';

@Component({
  selector: 'app-manual-payment-dialog',
  imports: [ReactiveFormsModule, NzAlertModule, NzFormModule, NzInputModule, NzModalModule],
  templateUrl: './manual-payment-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManualPaymentDialog {
  readonly isOpen = model(false);
  readonly business = input.required<Business>();

  protected readonly state = inject(BusinessDetailState);
  protected readonly maxNoteLength = MAX_PAYMENT_NOTE_LENGTH;
  protected readonly form = inject(NonNullableFormBuilder).group({
    amount: [null as number | null],
    note: [''],
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describePlatformFailure(code) : null;
  });

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        untracked(() => this.reset());
      }
    });
  }

  protected hasValidAmount(): boolean {
    const amount = this.form.controls.amount.value;
    return amount === null || isValidPaymentAmount(amount);
  }

  protected async submit(): Promise<void> {
    if (!this.hasValidAmount() || this.state.isWorking()) {
      return;
    }
    if (await this.state.recordPayment(this.payment())) {
      this.isOpen.set(false);
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  private payment(): ManualPayment {
    const { amount, note } = this.form.getRawValue();
    const trimmedNote = note.trim();
    return { amount, note: trimmedNote === '' ? null : trimmedNote };
  }

  private reset(): void {
    this.form.reset({ amount: this.business().monthlyPrice, note: '' });
    this.state.clearFailure();
  }
}
