import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UserSession } from '../../../core/session/user-session';
import { AuthRepository } from '../domain/auth-repository';
import { Credentials } from '../domain/credentials';
import { SignInError, SignInFailure } from '../domain/sign-in-error';
import { LoginDto } from './auth-dto';
import { toUserSession } from './auth-mapper';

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
}

function toFailure(error: unknown): SignInFailure {
  const status = error instanceof HttpErrorResponse ? error.status : null;
  if (status === HttpStatusCode.Unauthorized) {
    return 'invalid_credentials';
  }
  return status === HttpStatusCode.TooManyRequests ? 'too_many_attempts' : 'unavailable';
}
