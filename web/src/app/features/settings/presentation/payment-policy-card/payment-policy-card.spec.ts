import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { PaymentPolicyCard } from './payment-policy-card';

describe('PaymentPolicyCard', () => {
  let fakes: ReturnType<typeof createSettingsFakes>;
  let fixture: ComponentFixture<PaymentPolicyCard>;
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
      imports: [PaymentPolicyCard],
      providers: provideSettingsTesting(fakes),
    });
    fixture = TestBed.createComponent(PaymentPolicyCard);
    element = fixture.nativeElement;
    await settle();
  });

  it('lists the existing policies', () => {
    expect(rows()[0].textContent).toContain('Anticipo');
  });

  it('deletes a policy after confirming', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar la política de pago Anticipo?',
    );
    confirmDialogConfirmButton().click();
    await settle();

    expect(await fakes.policies.list()).toEqual([]);
  });

  it('keeps the policy when the deletion is cancelled', async () => {
    element.querySelector<HTMLButtonElement>('tbody button[aria-label^="Eliminar"]')!.click();
    await settle();

    confirmDialogCancelButton().click();
    await settle();

    expect(await fakes.policies.list()).toHaveLength(1);
  });

  it('creates a policy and shows it in the table', async () => {
    await type('policy-name', 'Pago total');
    await type('policy-percentage', '100');

    await submit();

    expect(rows().length).toBe(2);
    expect(rows()[1].textContent).toContain('Pago total');
  });

  it('keeps the table unchanged while the form is incomplete', async () => {
    await type('policy-name', 'Pago total');

    await submit();

    expect(rows().length).toBe(1);
  });

  it('explains why the API rejected a policy', async () => {
    fakes.policies.rejection = 'DUPLICATE';
    await type('policy-name', 'Anticipo');
    await type('policy-percentage', '50');

    await submit();

    expect(alert()).toBe('Ya existe un registro con ese nombre.');
  });

  it('shows a skeleton while the list loads', async () => {
    const loadingFixture = TestBed.createComponent(PaymentPolicyCard);
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).not.toBeNull();

    await loadingFixture.whenStable();
    loadingFixture.detectChanges();

    expect(loadingFixture.nativeElement.querySelector('nz-skeleton')).toBeNull();
  });
});
