import { ComponentFixture, TestBed } from '@angular/core/testing';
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

  it('disables creating until the form is complete', () => {
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });
});
