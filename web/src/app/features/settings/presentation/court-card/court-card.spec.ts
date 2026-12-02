import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { COURT_ROWS } from '../settings-preview';
import { CourtCard } from './court-card';

describe('CourtCard', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourtCard],
      providers: [provideNzIconsTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(CourtCard);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('renders the court form fields', () => {
    const labels = Array.from(element.querySelectorAll('nz-form-label')).map((label) =>
      label.textContent?.trim(),
    );

    expect(labels).toEqual([
      'Nombre de la cancha',
      'Precio por hora',
      'Categoría',
      'Política de pago',
    ]);
  });

  it('offers a create button', () => {
    expect(element.querySelector('button[type="submit"]')?.textContent?.trim()).toBe(
      'Crear cancha',
    );
  });

  it('lists the existing courts', () => {
    const rows = element.querySelectorAll('tbody tr');

    expect(rows.length).toBe(COURT_ROWS.length);
    expect(rows[0].textContent).toContain(COURT_ROWS[0].name);
    expect(rows[0].textContent).toContain(COURT_ROWS[0].category);
  });
});
