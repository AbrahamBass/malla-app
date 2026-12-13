import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { Session } from '../../../../core/session/session';
import {
  CALENDAR_URL,
  CHANGE_PASSWORD_URL,
  PLATFORM_URL,
} from '../../../../core/session/auth-guard';
import { SignIn } from '../../application/sign-in';
import { SignInError, SignInFailure } from '../../domain/sign-in-error';

const FAILURE_MESSAGES: Record<SignInFailure, string> = {
  invalid_credentials: 'Usuario o contraseña incorrectos',
  too_many_attempts: 'Demasiados intentos. Espera un minuto',
  unavailable: 'No fue posible ingresar. Intenta de nuevo',
};

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, NzButtonModule, NzIconModule, NzInputModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly signIn = inject(SignIn);
  private readonly router = inject(Router);
  private readonly session = inject(Session);

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly isSending = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected hasError(field: 'username' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSending()) {
      return;
    }
    this.isSending.set(true);
    this.failure.set(null);
    await this.enter();
    this.isSending.set(false);
  }

  private async enter(): Promise<void> {
    try {
      await this.signIn.execute(this.form.getRawValue());
      await this.router.navigateByUrl(this.destination());
    } catch (error) {
      const reason = error instanceof SignInError ? error.reason : 'unavailable';
      this.failure.set(FAILURE_MESSAGES[reason]);
    }
  }

  private destination(): string {
    if (this.session.mustChangePassword()) {
      return CHANGE_PASSWORD_URL;
    }
    return this.session.isPlatform() ? PLATFORM_URL : CALENDAR_URL;
  }
}
