import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { BusinessesState } from '../../application/businesses-state';
import { USERNAME_PATTERN } from '../../domain/business-rules';
import { NewBusiness } from '../../domain/new-business';
import { describePlatformFailure } from '../platform-labels';

@Component({
  selector: 'app-new-business-dialog',
  imports: [ReactiveFormsModule, NzAlertModule, NzFormModule, NzInputModule, NzModalModule],
  templateUrl: './new-business-dialog.html',
  styleUrl: './new-business-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewBusinessDialog {
  readonly isOpen = model(false);

  protected readonly state = inject(BusinessesState);
  protected readonly form = inject(NonNullableFormBuilder).group({
    businessName: ['', [Validators.required, Validators.maxLength(120)]],
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    username: ['', [Validators.required, Validators.pattern(USERNAME_PATTERN)]],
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

  protected hasError(field: 'businessName' | 'fullName' | 'username'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.state.isCreating()) {
      return;
    }
    const values = this.form.getRawValue();
    if (await this.state.create(this.trimmed(values))) {
      this.isOpen.set(false);
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  private reset(): void {
    this.form.reset();
    this.state.clearFailure();
  }

  private trimmed(values: NewBusiness): NewBusiness {
    return {
      businessName: values.businessName.trim(),
      fullName: values.fullName.trim(),
      username: values.username.trim(),
    };
  }
}
