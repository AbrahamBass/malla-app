import { Routes } from '@angular/router';
import { ChangePassword } from '../application/change-password';
import { SignIn } from '../application/sign-in';
import { AuthRepository } from '../domain/auth-repository';
import { AuthHttpRepository } from '../infrastructure/auth-http-repository';
import { ChangePasswordPage } from './change-password-page/change-password-page';
import { LoginPage } from './login-page/login-page';

export const authRoutes: Routes = [
  {
    path: '',
    component: LoginPage,
    providers: [SignIn, { provide: AuthRepository, useClass: AuthHttpRepository }],
  },
];

export const changePasswordRoutes: Routes = [
  {
    path: '',
    component: ChangePasswordPage,
    providers: [ChangePassword, { provide: AuthRepository, useClass: AuthHttpRepository }],
  },
];
