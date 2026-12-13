import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { Session } from '../../../../core/session/session';
import { aTemporaryPasswordSession } from '../../../../core/session/testing';
import { ChangePassword } from '../../application/change-password';
import { AuthRepository } from '../../domain/auth-repository';
import { FakeAuthRepository } from '../../testing/fake-auth-repository';
import { ChangePasswordPage } from './change-password-page';

@Component({ template: '' })
class BlankPage {}

describe('ChangePasswordPage', () => {
  let fixture: ComponentFixture<ChangePasswordPage>;
  let element: HTMLElement;
  let repository: FakeAuthRepository;

  const field = (id: string): HTMLInputElement => element.querySelector(`#${id}`)!;
  const currentInput = (): HTMLInputElement => field('change-current');
  const newInput = (): HTMLInputElement => field('change-new');
  const confirmationInput = (): HTMLInputElement => field('change-confirmation');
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

  async function fill(current: string, next: string, confirmation: string): Promise<void> {
    await type(currentInput(), current);
    await type(newInput(), next);
    await type(confirmationInput(), confirmation);
  }

  beforeEach(async () => {
    sessionStorage.clear();
    repository = new FakeAuthRepository();
    TestBed.configureTestingModule({
      imports: [ChangePasswordPage],
      providers: [
        provideRouter([{ path: 'calendar', component: BlankPage }]),
        provideNzIconsTesting(),
        ChangePassword,
        { provide: AuthRepository, useValue: repository },
      ],
    });
    TestBed.inject(Session).start(aTemporaryPasswordSession());
    fixture = TestBed.createComponent(ChangePasswordPage);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => sessionStorage.clear());

  it('shows the logo above a card titled for the password change', () => {
    expect(element.querySelector('.logo__name')?.textContent?.trim()).toBe('Cloud');
    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe(
      'Cambia tu contraseña',
    );
  });

  it('has the password change as the main heading for assistive technology', () => {
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Cambiar contraseña');
  });

  it('explains why the password must change', () => {
    expect(element.textContent).toContain('reemplaza la contraseña temporal');
  });

  it('labels the three password fields', () => {
    const label = (id: string) => element.querySelector(`label[for="${id}"]`)?.textContent?.trim();

    expect(label('change-current')).toBe('Contraseña temporal');
    expect(label('change-new')).toBe('Nueva contraseña');
    expect(label('change-confirmation')).toBe('Confirma la nueva contraseña');
  });

  it('helps password managers with the right autocomplete values', () => {
    expect(currentInput().autocomplete).toBe('current-password');
    expect(newInput().autocomplete).toBe('new-password');
    expect(confirmationInput().autocomplete).toBe('new-password');
  });

  it('hides every password by default', () => {
    expect(currentInput().type).toBe('password');
    expect(newInput().type).toBe('password');
    expect(confirmationInput().type).toBe('password');
  });

  it('states the minimum length of the new password', () => {
    expect(element.textContent).toContain('Mínimo 8 caracteres.');
  });

  it('shows no error before the person interacts', () => {
    expect(alerts()).toEqual([]);
  });

  it('asks for the three passwords when submitting an empty form', async () => {
    await submit();

    expect(alerts()).toEqual([
      'Ingresa tu contraseña temporal',
      'Ingresa la nueva contraseña',
      'Confirma la nueva contraseña',
    ]);
    expect(repository.changes).toEqual([]);
  });

  it('marks the invalid fields for assistive technology', async () => {
    await submit();

    expect(currentInput().getAttribute('aria-invalid')).toBe('true');
    expect(newInput().getAttribute('aria-invalid')).toBe('true');
    expect(confirmationInput().getAttribute('aria-invalid')).toBe('true');
  });

  it('shows only the error of the field that was left empty', async () => {
    newInput().dispatchEvent(new Event('blur'));
    await settle();

    expect(alerts()).toEqual(['Ingresa la nueva contraseña']);
  });

  it('rejects a new password shorter than 8 characters', async () => {
    await fill('temporal-1', '1234567', '1234567');

    await submit();

    expect(alerts()).toEqual(['La contraseña debe tener al menos 8 caracteres']);
    expect(repository.changes).toEqual([]);
  });

  it('accepts a new password of exactly 8 characters', async () => {
    await fill('temporal-1', '12345678', '12345678');

    await submit();

    expect(alerts()).toEqual([]);
    expect(repository.changes).toHaveLength(1);
  });

  it('rejects a confirmation that does not match', async () => {
    await fill('temporal-1', 'definitiva-2', 'definitiva-3');

    await submit();

    expect(alerts()).toEqual(['Las contraseñas no coinciden']);
    expect(repository.changes).toEqual([]);
  });

  it('clears the mismatch once the confirmation matches', async () => {
    await fill('temporal-1', 'definitiva-2', 'definitiva-3');
    await submit();

    await type(confirmationInput(), 'definitiva-2');

    expect(alerts()).toEqual([]);
  });

  it('shows and hides a password with the eye button', async () => {
    const toggle = element.querySelector<HTMLElement>('.ant-input-password-icon')!;

    toggle.click();
    await settle();

    expect(currentInput().type).toBe('text');
  });

  it('has a full width button to change the password', () => {
    expect(submitButton().textContent?.trim()).toBe('Cambiar contraseña');
    expect(submitButton().classList.contains('ant-btn-block')).toBe(true);
  });

  it('sends both passwords, clears the temporary flag and opens the calendar', async () => {
    await fill('temporal-1', 'definitiva-2', 'definitiva-2');

    await submit();

    expect(repository.changes).toEqual([
      { currentPassword: 'temporal-1', newPassword: 'definitiva-2' },
    ]);
    expect(TestBed.inject(Session).mustChangePassword()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/calendar');
  });

  it('explains when the temporary password is wrong and stays on the page', async () => {
    repository.changeFailure = 'wrong_current_password';
    await fill('equivocada', 'definitiva-2', 'definitiva-2');

    await submit();

    expect(alerts()).toEqual(['La contraseña temporal no es correcta']);
    expect(TestBed.inject(Session).mustChangePassword()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('explains when the service is unavailable', async () => {
    repository.changeFailure = 'unavailable';
    await fill('temporal-1', 'definitiva-2', 'definitiva-2');

    await submit();

    expect(alerts()).toEqual(['No fue posible cambiar la contraseña. Intenta de nuevo']);
  });

  it('lets the person try again after a failure', async () => {
    repository.changeFailure = 'wrong_current_password';
    await fill('equivocada', 'definitiva-2', 'definitiva-2');
    await submit();

    repository.changeFailure = null;
    await type(currentInput(), 'temporal-1');
    await submit();

    expect(alerts()).toEqual([]);
    expect(TestBed.inject(Router).url).toBe('/calendar');
  });
});
