import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UserSession } from '../../../core/session/user-session';
import { AuthRepository } from '../domain/auth-repository';
import { ChangePasswordError, ChangePasswordFailure } from '../domain/change-password-error';
import { Credentials } from '../domain/credentials';
import { PasswordChange } from '../domain/password-change';
import { SignInError, SignInFailure } from '../domain/sign-in-error';
import { ChangePasswordDto, LoginDto } from './auth-dto';
import { toUserSession } from './auth-mapper';

const WRONG_CURRENT_PASSWORD_CODE = 'INVALID_CREDENTIALS';

@Injectable()
export class AuthHttpRepository extends AuthRepository {
  private readonly http = inject(HttpClient);

  async signIn(credentials: Credentials): Promise<UserSession> {
    try {
      const dto = await firstValueFrom(this.http.post<LoginDto>('/api/auth/login', credentials));
      return toUserSession(dto);
    } catch (error) {
      throw new SignInError(toFailure(error));
    }
  }

  async changePassword(change: PasswordChange): Promise<void> {
    const dto: ChangePasswordDto = change;
    try {
      await firstValueFrom(this.http.post<void>('/api/auth/password', dto));
    } catch (error) {
      throw new ChangePasswordError(toChangeFailure(error));
    }
  }
}

function toFailure(error: unknown): SignInFailure {
  const status = error instanceof HttpErrorResponse ? error.status : null;
  if (status === HttpStatusCode.Unauthorized) {
    return 'invalid_credentials';
  }
  return status === HttpStatusCode.TooManyRequests ? 'too_many_attempts' : 'unavailable';
}

function toChangeFailure(error: unknown): ChangePasswordFailure {
  if (!(error instanceof HttpErrorResponse) || error.status !== HttpStatusCode.BadRequest) {
    return 'unavailable';
  }
  return error.error?.code === WRONG_CURRENT_PASSWORD_CODE
    ? 'wrong_current_password'
    : 'unavailable';
}
