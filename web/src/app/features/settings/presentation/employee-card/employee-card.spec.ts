import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { EMPLOYEE_ROWS } from '../settings-preview';
import { EmployeeCard } from './employee-card';

describe('EmployeeCard', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeCard],
      providers: [provideNzIconsTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(EmployeeCard);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('renders the employee form fields', () => {
    const labels = Array.from(element.querySelectorAll('nz-form-label')).map((label) =>
      label.textContent?.trim(),
    );

    expect(labels).toEqual(['Nombre completo', 'Usuario', 'Rol']);
  });

  it('offers a create button', () => {
    expect(element.querySelector('button[type="submit"]')?.textContent?.trim()).toBe(
      'Crear empleado',
    );
  });

  it('lists the existing employees', () => {
    const rows = element.querySelectorAll('tbody tr');

    expect(rows.length).toBe(EMPLOYEE_ROWS.length);
    expect(rows[0].textContent).toContain(EMPLOYEE_ROWS[0].fullName);
    expect(rows[0].textContent).toContain(`@${EMPLOYEE_ROWS[0].username}`);
  });
});
