import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { BusinessDetailState } from '../../application/business-detail-state';
import { isValidTrialDays, MAX_TRIAL_DAYS, MIN_TRIAL_DAYS } from '../../domain/business-rules';
import { describePlatformFailure } from '../platform-labels';

const DEFAULT_EXTENSION_DAYS = 7;

@Component({
  selector: 'app-extend-trial-dialog',
  imports: [ReactiveFormsModule, NzAlertModule, NzFormModule, NzInputModule, NzModalModule],
  templateUrl: './extend-trial-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExtendTrialDialog {
  readonly isOpen = model(false);

  protected readonly state = inject(BusinessDetailState);
  protected readonly minDays = MIN_TRIAL_DAYS;
  protected readonly maxDays = MAX_TRIAL_DAYS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    days: [DEFAULT_EXTENSION_DAYS as number | null],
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

  protected hasValidDays(): boolean {
    const days = this.form.controls.days.value;
    return days !== null && isValidTrialDays(days);
  }

  protected async submit(): Promise<void> {
    const days = this.form.controls.days.value;
    if (days === null || !this.hasValidDays() || this.state.isWorking()) {
      return;
    }
    if (await this.state.extendTrial(days)) {
      this.isOpen.set(false);
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  private reset(): void {
    this.form.reset({ days: DEFAULT_EXTENSION_DAYS });
    this.state.clearFailure();
  }
}
