import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { RejectedChangeError } from '../../../../core/http/rejected-change-error';
import { Session } from '../../../../core/session/session';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { UpdateProfile } from '../../application/update-profile';
import { ROLE_LABELS, USERNAME_PATTERN } from '../settings-options';

@Component({
  selector: 'app-profile-card',
  imports: [ReactiveFormsModule, NzCardModule, NzFormModule, NzInputModule, NzButtonModule],
  templateUrl: './profile-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileCard {
  private readonly updateProfile = inject(UpdateProfile);
  private readonly user = inject(Session).user();

  protected readonly message = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: [this.user?.fullName ?? '', Validators.required],
    roleName: { value: this.user ? ROLE_LABELS[this.user.role] : '', disabled: true },
    username: [
      this.user?.username ?? '',
      [Validators.required, Validators.pattern(USERNAME_PATTERN)],
    ],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      return;
    }
    this.isSaving.set(true);
    this.message.set(await this.attemptSave());
    this.isSaving.set(false);
  }

  private async attemptSave(): Promise<string> {
    const { fullName, username } = this.form.getRawValue();
    try {
      await this.updateProfile.execute({ fullName, username });
      return 'Cambios guardados.';
    } catch (error) {
      return describeFailure(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
    }
  }
}
