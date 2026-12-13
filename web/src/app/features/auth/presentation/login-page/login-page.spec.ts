import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { Component } from '@angular/core';
import { Session } from '../../../../core/session/session';
import { aSession, aTemporaryPasswordSession } from '../../../../core/session/testing';
import { SignIn } from '../../application/sign-in';
import { AuthRepository } from '../../domain/auth-repository';
import { FakeAuthRepository } from '../../testing/fake-auth-repository';
import { LoginPage } from './login-page';

@Component({ template: '' })
class BlankPage {}

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let element: HTMLElement;
  let repository: FakeAuthRepository;

  const usernameInput = (): HTMLInputElement => element.querySelector('#login-username')!;
  const passwordInput = (): HTMLInputElement => element.querySelector('#login-password')!;
  const form = (): HTMLFormElement => element.querySelector('form')!;
  const submitButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const alerts = (): string[] =>
    Array.from(element.querySelectorAll('[role="alert"]')).map(
      (alert) => alert.textContent?.trim() ?? '',
    );

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function type(input: HTMLInputElement, value: string): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  async function submit(): Promise<void> {
    form().dispatchEvent(new Event('submit'));
    await settle();
  }

  beforeEach(async () => {
    sessionStorage.clear();
    repository = new FakeAuthRepository();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([
          { path: 'calendar', component: BlankPage },
          { path: 'change-password', component: BlankPage },
          { path: 'platform', component: BlankPage },
        ]),
        provideNzIconsTesting(),
        SignIn,
        { provide: AuthRepository, useValue: repository },
      ],
    });
    fixture = TestBed.createComponent(LoginPage);
    element = fixture.nativeElement;
    await settle();
  });

  it('shows the logo with the brand name', () => {
    expect(element.querySelector('.logo__name')?.textContent?.trim()).toBe('Cloud');
    expect(element.querySelector('.logo nz-icon')).not.toBeNull();
  });

  it('shows the software the system runs on', () => {
    const lines = Array.from(element.querySelectorAll('.powered > *')).map((line) =>
      line.textContent?.trim(),
    );

    expect(lines).toEqual(['funciona en', 'Software de reserva Malla']);
  });

  it('has the sign in title as the main heading for assistive technology', () => {
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Iniciar sesión');
  });

  it('is a plain page without a card or side panels', () => {
    expect(element.querySelector('.card, .brand, .access')).toBeNull();
  });

  it('shows the field names as placeholders', () => {
    expect(usernameInput().placeholder).toBe('Usuario');
    expect(passwordInput().placeholder).toBe('Contraseña');
  });

  it('labels the username and password fields', () => {
    const label = (id: string) => element.querySelector(`label[for="${id}"]`)?.textContent?.trim();

    expect(label('login-username')).toBe('Usuario');
    expect(label('login-password')).toBe('Contraseña');
  });

  it('helps password managers with the right autocomplete values', () => {
    expect(usernameInput().autocomplete).toBe('username');
    expect(passwordInput().autocomplete).toBe('current-password');
  });

  it('hides the password by default', () => {
    expect(passwordInput().type).toBe('password');
  });

  it('shows no error before the person interacts', () => {
    expect(alerts()).toEqual([]);
  });

  it('shows both errors when submitting an empty form', async () => {
    await submit();

    expect(alerts()).toEqual(['Ingresa tu usuario', 'Ingresa tu contraseña']);
  });

  it('marks the invalid fields for assistive technology', async () => {
    await submit();

    expect(usernameInput().getAttribute('aria-invalid')).toBe('true');
    expect(passwordInput().getAttribute('aria-invalid')).toBe('true');
  });

  it('shows only the error of the field that was left empty', async () => {
    usernameInput().dispatchEvent(new Event('blur'));
    await settle();

    expect(alerts()).toEqual(['Ingresa tu usuario']);
  });

  it('clears an error once the field has a value', async () => {
    await submit();

    await type(usernameInput(), 'cperez');

    expect(alerts()).toEqual(['Ingresa tu contraseña']);
  });

  it('shows no error when both fields have a value', async () => {
    await type(usernameInput(), 'cperez');
    await type(passwordInput(), 'secreto');

    await submit();

    expect(alerts()).toEqual([]);
  });

  it('shows and hides the password with the eye button', async () => {
    const toggle = element.querySelector<HTMLElement>('.ant-input-password-icon')!;

    toggle.click();
    await settle();
    expect(passwordInput().type).toBe('text');

    toggle.click();
    await settle();
    expect(passwordInput().type).toBe('password');
  });

  it('has a full width sign in button', () => {
    expect(submitButton().textContent?.trim()).toBe('Ingresar');
    expect(submitButton().classList.contains('ant-btn-block')).toBe(true);
  });

  it('signs in and opens the calendar', async () => {
    await type(usernameInput(), 'cperez');
    await type(passwordInput(), 'secreto');

    await submit();

    expect(TestBed.inject(Session).user()?.username).toBe('agomez');
    expect(TestBed.inject(Router).url).toBe('/calendar');
  });

  it('explains why the sign in failed and stays on the page', async () => {
    repository.failure = 'invalid_credentials';
    await type(usernameInput(), 'cperez');
    await type(passwordInput(), 'secreto');

    await submit();

    expect(alerts()).toEqual(['Usuario o contraseña incorrectos']);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('opens the password change when the user still has a temporary password', async () => {
    repository.session = aTemporaryPasswordSession('receptionist');
    await type(usernameInput(), 'cperez');
    await type(passwordInput(), 'temporal');

    await submit();

    expect(TestBed.inject(Router).url).toBe('/change-password');
    expect(TestBed.inject(Session).mustChangePassword()).toBe(true);
  });

  it('opens the platform section for the platform owner', async () => {
    repository.session = aSession('platform');
    await type(usernameInput(), 'owner');
    await type(passwordInput(), 'secreto');

    await submit();

    expect(TestBed.inject(Router).url).toBe('/platform');
  });

  it('opens the password change first when the platform owner has a temporary password', async () => {
    repository.session = aTemporaryPasswordSession('platform');
    await type(usernameInput(), 'owner');
    await type(passwordInput(), 'temporal');

    await submit();

    expect(TestBed.inject(Router).url).toBe('/change-password');
  });
});
