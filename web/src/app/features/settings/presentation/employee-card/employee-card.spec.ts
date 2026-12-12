import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { EmployeeCard } from './employee-card';

describe('EmployeeCard', () => {
  let fakes: ReturnType<typeof createSettingsFakes>;
  let fixture: ComponentFixture<EmployeeCard>;
  let element: HTMLElement;

  const rows = () => Array.from(element.querySelectorAll('tbody tr'));
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function type(id: string, value: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>(`#${id}, #${id} input`);
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    }
    await settle();
  }

  async function submit(): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await settle();
  }

  beforeEach(async () => {
    sessionStorage.clear();
    fakes = createSettingsFakes();
    TestBed.configureTestingModule({
      imports: [EmployeeCard],
      providers: provideSettingsTesting(fakes),
    });
    fixture = TestBed.createComponent(EmployeeCard);
    element = fixture.nativeElement;
    await settle();
  });

  it('lists the existing employees with their role', () => {
    expect(rows()[0].textContent).toContain('Laura Gómez');
    expect(rows()[0].textContent).toContain('Recepcionista');
  });

  it('asks for a password for the new employee', () => {
    expect(element.querySelector<HTMLInputElement>('#employee-password')?.type).toBe('password');
  });

  it('deletes a employee after confirming', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar al empleado Laura Gómez?',
    );
    confirmDialogConfirmButton().click();
    await settle();

    expect(await fakes.employees.list()).toEqual([]);
  });

  it('keeps the employee when the deletion is cancelled', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    confirmDialogCancelButton().click();
    await settle();

    expect(await fakes.employees.list()).toHaveLength(1);
  });

  it('disables creating until the form is complete', () => {
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });

  it('shows a skeleton while the list loads', async () => {
    const loadingFixture = TestBed.createComponent(EmployeeCard);
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).not.toBeNull();

    await loadingFixture.whenStable();
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).toBeNull();
  });
});
