import { Routes } from '@angular/router';
import { SignIn } from '../application/sign-in';
import { AuthRepository } from '../domain/auth-repository';
import { AuthHttpRepository } from '../infrastructure/auth-http-repository';
import { LoginPage } from './login-page/login-page';

export const authRoutes: Routes = [
  {
    path: '',
    component: LoginPage,
    providers: [SignIn, { provide: AuthRepository, useClass: AuthHttpRepository }],
  },
];
