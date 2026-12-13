import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { CALENDAR_URL } from '../../../../core/session/auth-guard';
import { ChangePassword } from '../../application/change-password';
import { ChangePasswordError, ChangePasswordFailure } from '../../domain/change-password-error';
import { isConfirmed, isLongEnough, MIN_PASSWORD_LENGTH } from '../../domain/password-rules';

type Field = 'currentPassword' | 'newPassword' | 'confirmation';

const REQUIRED_MESSAGES: Readonly<Record<Field, string>> = {
  currentPassword: 'Ingresa tu contraseña temporal',
  newPassword: 'Ingresa la nueva contraseña',
  confirmation: 'Confirma la nueva contraseña',
};

const TOO_SHORT_MESSAGE = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
const MISMATCH_MESSAGE = 'Las contraseñas no coinciden';

const FAILURE_MESSAGES: Readonly<Record<ChangePasswordFailure, string>> = {
  wrong_current_password: 'La contraseña temporal no es correcta',
  unavailable: 'No fue posible cambiar la contraseña. Intenta de nuevo',
};

@Component({
  selector: 'app-change-password-page',
  imports: [ReactiveFormsModule, NzButtonModule, NzCardModule, NzIconModule, NzInputModule],
  templateUrl: './change-password-page.html',
  styleUrl: './change-password-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordPage {
  private readonly changePassword = inject(ChangePassword);
  private readonly router = inject(Router);

  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly form = inject(NonNullableFormBuilder).group({
    currentPassword: [''],
    newPassword: [''],
    confirmation: [''],
  });
  protected readonly isSending = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected errorOf(field: Field): string | null {
    return this.form.controls[field].touched ? this.problemOf(field) : null;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.hasProblems() || this.isSending()) {
      return;
    }
    this.isSending.set(true);
    this.failure.set(null);
    await this.change();
    this.isSending.set(false);
  }

  private problemOf(field: Field): string | null {
    const { newPassword, confirmation } = this.form.getRawValue();
    const value = this.form.controls[field].value;
    if (value === '') {
      return REQUIRED_MESSAGES[field];
    }
    if (field === 'newPassword' && !isLongEnough(newPassword)) {
      return TOO_SHORT_MESSAGE;
    }
    if (field === 'confirmation' && !isConfirmed(newPassword, confirmation)) {
      return MISMATCH_MESSAGE;
    }
    return null;
  }

  private hasProblems(): boolean {
    const fields: readonly Field[] = ['currentPassword', 'newPassword', 'confirmation'];
    return fields.some((field) => this.problemOf(field) !== null);
  }

  private async change(): Promise<void> {
    const { currentPassword, newPassword } = this.form.getRawValue();
    try {
      await this.changePassword.execute({ currentPassword, newPassword });
      await this.router.navigateByUrl(CALENDAR_URL);
    } catch (error) {
      const reason = error instanceof ChangePasswordError ? error.reason : 'unavailable';
      this.failure.set(FAILURE_MESSAGES[reason]);
    }
  }
}
