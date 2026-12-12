import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { CourtCard } from './court-card';

describe('CourtCard', () => {
  let fakes: ReturnType<typeof createSettingsFakes>;
  let fixture: ComponentFixture<CourtCard>;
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
      imports: [CourtCard],
      providers: provideSettingsTesting(fakes),
    });
    fixture = TestBed.createComponent(CourtCard);
    element = fixture.nativeElement;
    await settle();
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

  it('lists the existing courts with the name of their policy', () => {
    expect(rows()[0].textContent).toContain('Cancha 1');
    expect(rows()[0].textContent).toContain('Anticipo');
  });

  it('deletes a court after confirming', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar la cancha Cancha 1?',
    );
    confirmDialogConfirmButton().click();
    await settle();

    expect(await fakes.courts.list()).toEqual([]);
  });

  it('keeps the court when the deletion is cancelled', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    confirmDialogCancelButton().click();
    await settle();

    expect(await fakes.courts.list()).toHaveLength(1);
  });

  it('disables creating until the form is complete', () => {
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });

  it('shows a skeleton while the list loads', async () => {
    const loadingFixture = TestBed.createComponent(CourtCard);
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).not.toBeNull();

    await loadingFixture.whenStable();
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).toBeNull();
  });
});
