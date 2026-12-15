import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import {
  aBusiness,
  aDetail,
  anEvent,
  anInvoice,
  aPaidBusiness,
  aSuspendedBusiness,
} from '../../testing/a-business';
import { FakePlatformRepository } from '../../testing/fake-platform-repository';
import { providePlatformTesting } from '../../testing/provide-platform-testing';
import { BusinessDetailPage } from './business-detail-page';

describe('BusinessDetailPage', () => {
  let repository: FakePlatformRepository;
  let fixture: ComponentFixture<BusinessDetailPage>;
  let element: HTMLElement;

  const text = (): string => element.textContent ?? '';
  const modalBody = (): string => document.body.querySelector('.ant-modal-body')?.textContent ?? '';
  const modalOk = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary')!;
  const field = (id: string): HTMLInputElement => document.body.querySelector(`#${id}`)!;
  const buttonNamed = (label: string): HTMLButtonElement | undefined =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );
  const stats = (): string[][] =>
    Array.from(element.querySelectorAll('nz-statistic')).map((stat) => [
      stat.querySelector('.ant-statistic-title')?.textContent?.trim() ?? '',
      stat.querySelector('.ant-statistic-content')?.textContent?.trim() ?? '',
    ]);

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  function create(): void {
    TestBed.configureTestingModule({
      imports: [BusinessDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'b1' }) } },
        },
        ...providePlatformTesting(repository),
      ],
    });
    fixture = TestBed.createComponent(BusinessDetailPage);
    element = fixture.nativeElement;
  }

  async function render(detail = aDetail()): Promise<void> {
    repository.details.set('b1', detail);
    create();
    await settle();
  }

  async function type(input: HTMLInputElement, value: string): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  beforeEach(() => {
    repository = new FakePlatformRepository();
  });

  it('shows a skeleton while the business loads', async () => {
    repository.details.set('b1', aDetail());
    create();

    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();
    await settle();
    expect(element.querySelector('nz-skeleton')).toBeNull();
  });

  it('explains when the business cannot be loaded and offers to retry', async () => {
    repository.isDown = true;
    await render();

    expect(text()).toContain('No fue posible cargar el negocio.');

    repository.isDown = false;
    buttonNamed('Reintentar')?.click();
    await settle();

    expect(text()).toContain('Canchas El Golazo');
  });

  it('links back to the list', async () => {
    await render();

    expect(element.querySelector('a.back')?.getAttribute('href')).toBe('/platform');
  });

  it('shows the business with its state and price in the header', async () => {
    await render();

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe(
      'Canchas El Golazo',
    );
    expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Prueba');
    expect(element.querySelector('.ant-card-extra')?.textContent).toContain('$ 129.900 al mes');
    expect(text()).toContain('Usuario administrador: golazo');
  });

  it('shows when it expires, when it blocks and the days left', async () => {
    await render();

    expect(stats()).toEqual([
      ['Vence el', '17 de enero de 2026'],
      ['Se bloquea el', '22 de enero de 2026'],
      ['Días restantes', '10'],
    ]);
  });

  describe('actions', () => {
    it('offers to extend the trial, register a payment and suspend a trial business', async () => {
      await render();

      expect(buttonNamed('Extender prueba')).toBeDefined();
      expect(buttonNamed('Registrar pago manual')).toBeDefined();
      expect(buttonNamed('Suspender')).toBeDefined();
      expect(buttonNamed('Reactivar')).toBeUndefined();
    });

    it('does not offer to extend the trial once the business paid', async () => {
      await render(aDetail({ business: aPaidBusiness() }));

      expect(buttonNamed('Extender prueba')).toBeUndefined();
      expect(buttonNamed('Registrar pago manual')).toBeDefined();
    });

    it('offers to reactivate a suspended business instead of suspending it', async () => {
      await render(aDetail({ business: aSuspendedBusiness() }));

      expect(buttonNamed('Reactivar')).toBeDefined();
      expect(buttonNamed('Suspender')).toBeUndefined();
    });

    it('offers no payment for a canceled business', async () => {
      await render(aDetail({ business: aBusiness({ status: 'canceled' }) }));

      expect(buttonNamed('Registrar pago manual')).toBeUndefined();
      expect(buttonNamed('Suspender')).toBeUndefined();
      expect(buttonNamed('Reactivar')).toBeUndefined();
    });
  });

  describe('extend trial', () => {
    async function openDialog(): Promise<void> {
      await render();
      buttonNamed('Extender prueba')?.click();
      await settle();
    }

    it('asks for the days with 7 as the default', async () => {
      await openDialog();

      expect(modalBody()).toContain('Días a agregar');
      expect(field('extend-days').value).toBe('7');
    });

    it('extends the trial by the days typed and closes', async () => {
      await openDialog();
      await type(field('extend-days'), '15');

      modalOk().click();
      await settle();

      expect(repository.extensions).toEqual([{ id: 'b1', days: 15 }]);
      expect(modalBody()).toBe('');
    });

    it.each([['0'], ['366'], ['-3'], ['']])('does not allow %s days', async (days) => {
      await openDialog();

      await type(field('extend-days'), days);

      expect(modalOk().disabled).toBe(true);
    });

    it.each([['1'], ['365']])('allows %s days', async (days) => {
      await openDialog();

      await type(field('extend-days'), days);

      expect(modalOk().disabled).toBe(false);
    });

    it('explains when the trial is already over and keeps the dialog open', async () => {
      repository.rejection = 'TRIAL_OVER';
      await openDialog();

      modalOk().click();
      await settle();

      expect(modalBody()).toContain('Este negocio ya pagó: su prueba no se puede extender.');
    });

    it('starts with the default days every time it opens', async () => {
      await openDialog();
      await type(field('extend-days'), '30');
      document.body
        .querySelector<HTMLButtonElement>('.ant-modal-footer button:not(.ant-btn-primary)')
        ?.click();
      await settle();

      buttonNamed('Extender prueba')?.click();
      await settle();

      expect(field('extend-days').value).toBe('7');
    });
  });

  describe('manual payment', () => {
    async function openDialog(): Promise<void> {
      await render();
      buttonNamed('Registrar pago manual')?.click();
      await settle();
    }

    it('prefills the amount with the monthly price', async () => {
      await openDialog();

      expect(field('payment-amount').value).toBe('129900');
      expect(field('payment-note').value).toBe('');
    });

    it('registers the payment with the amount and the note', async () => {
      await openDialog();
      await type(field('payment-amount'), '100000');
      await type(field('payment-note'), '  Transferencia  ');

      modalOk().click();
      await settle();

      expect(repository.payments).toEqual([
        { id: 'b1', payment: { amount: 100000, note: 'Transferencia' } },
      ]);
      expect(modalBody()).toBe('');
    });

    it('sends the prefilled price and no note by default', async () => {
      await openDialog();

      modalOk().click();
      await settle();

      expect(repository.payments[0].payment).toEqual({ amount: 129900, note: null });
    });

    it('sends no amount when it is cleared', async () => {
      await openDialog();
      await type(field('payment-amount'), '');

      modalOk().click();
      await settle();

      expect(repository.payments[0].payment.amount).toBeNull();
    });

    it.each([['0'], ['100000001'], ['-5'], ['1.5']])(
      'does not allow the amount %s',
      async (amount) => {
        await openDialog();

        await type(field('payment-amount'), amount);

        expect(modalOk().disabled).toBe(true);
      },
    );

    it('limits the note to 200 characters', async () => {
      await openDialog();

      expect(field('payment-note').getAttribute('maxlength')).toBe('200');
    });

    it('shows the new state of the business after the payment', async () => {
      await openDialog();

      modalOk().click();
      await settle();

      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Activo');
      expect(buttonNamed('Extender prueba')).toBeUndefined();
    });

    it.each([
      ['SUBSCRIPTION_NOT_RENEWABLE', 'ya pagó el próximo mes'],
      ['SUBSCRIPTION_CANCELED', 'está cancelada'],
    ])('explains %s and keeps the dialog open', async (code, message) => {
      repository.rejection = code;
      await openDialog();

      modalOk().click();
      await settle();

      expect(modalBody()).toContain(message);
      expect(repository.payments).toEqual([]);
    });
  });

  describe('suspend and reactivate', () => {
    it('asks for confirmation before suspending', async () => {
      await render();

      buttonNamed('Suspender')?.click();
      await settle();

      expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
        '¿Suspender este negocio?',
      );
      expect(repository.suspensions).toEqual([]);
    });

    it('suspends once confirmed and shows the new state', async () => {
      await render();

      buttonNamed('Suspender')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(repository.suspensions).toEqual(['b1']);
      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Suspendido');
      expect(buttonNamed('Reactivar')).toBeDefined();
      expect(buttonNamed('Suspender')).toBeUndefined();
    });

    it('keeps the business when the confirmation is cancelled', async () => {
      await render();

      buttonNamed('Suspender')?.click();
      await settle();
      confirmDialogCancelButton().click();
      await settle();

      expect(repository.suspensions).toEqual([]);
      expect(buttonNamed('Suspender')).toBeDefined();
    });

    it('explains when the business cannot be suspended', async () => {
      repository.rejection = 'NOT_ACTIVE';
      await render();

      buttonNamed('Suspender')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(element.querySelector('[role="alert"]')?.textContent).toContain(
        'El negocio no está activo',
      );
    });

    it('reactivates once confirmed', async () => {
      await render(aDetail({ business: aSuspendedBusiness() }));

      buttonNamed('Reactivar')?.click();
      await settle();
      expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
        '¿Reactivar este negocio?',
      );
      confirmDialogConfirmButton().click();
      await settle();

      expect(repository.reactivations).toEqual(['b1']);
      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Prueba');
      expect(buttonNamed('Suspender')).toBeDefined();
    });

    it('explains when the business cannot be reactivated', async () => {
      repository.rejection = 'NOT_SUSPENDED';
      await render(aDetail({ business: aSuspendedBusiness() }));

      buttonNamed('Reactivar')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(element.querySelector('[role="alert"]')?.textContent).toContain(
        'El negocio no está suspendido',
      );
    });
  });

  describe('web listing', () => {
    it('shows the listing tag next to the access tag', async () => {
      await render(aDetail({ business: aBusiness({ listing: 'published' }) }));

      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Web: Publicada');
    });

    it('offers neither action while the business has no listing', async () => {
      await render();

      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Web: Sin publicar');
      expect(buttonNamed('Ocultar de la web')).toBeUndefined();
      expect(buttonNamed('Mostrar en la web')).toBeUndefined();
    });

    it('asks for confirmation before hiding', async () => {
      await render(aDetail({ business: aBusiness({ listing: 'published' }) }));

      buttonNamed('Ocultar de la web')?.click();
      await settle();

      expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
        '¿Ocultar este centro de la web?',
      );
      expect(repository.hidings).toEqual([]);
    });

    it('hides the listing once confirmed and offers to show it again', async () => {
      await render(aDetail({ business: aBusiness({ listing: 'published' }) }));

      buttonNamed('Ocultar de la web')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(repository.hidings).toEqual(['b1']);
      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Web: Oculta');
      expect(buttonNamed('Ocultar de la web')).toBeUndefined();
      expect(buttonNamed('Mostrar en la web')).toBeDefined();
    });

    it('keeps the listing when hiding is cancelled', async () => {
      await render(aDetail({ business: aBusiness({ listing: 'published' }) }));

      buttonNamed('Ocultar de la web')?.click();
      await settle();
      confirmDialogCancelButton().click();
      await settle();

      expect(repository.hidings).toEqual([]);
      expect(buttonNamed('Ocultar de la web')).toBeDefined();
    });

    it('shows the listing once confirmed', async () => {
      await render(aDetail({ business: aBusiness({ listing: 'hidden' }) }));

      buttonNamed('Mostrar en la web')?.click();
      await settle();
      expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
        '¿Mostrar este centro en la web?',
      );
      confirmDialogConfirmButton().click();
      await settle();

      expect(repository.showings).toEqual(['b1']);
      expect(element.querySelector('.ant-card-extra')?.textContent).toContain('Web: Publicada');
      expect(buttonNamed('Ocultar de la web')).toBeDefined();
    });

    it('explains when the listing cannot be changed', async () => {
      repository.rejection = 'UNKNOWN';
      await render(aDetail({ business: aBusiness({ listing: 'published' }) }));

      buttonNamed('Ocultar de la web')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(element.querySelector('[role="alert"]')?.textContent).toContain(
        'No fue posible completar la acción',
      );
    });
  });

  describe('invoices', () => {
    it('lists the invoices of the business', async () => {
      await render(aDetail({ invoices: [anInvoice({ method: 'manual' })] }));

      const cells = Array.from(element.querySelectorAll('nz-table tbody td')).map((cell) =>
        cell.textContent?.trim(),
      );
      expect(cells).toEqual([
        '1',
        '17 de enero de 2026 al 17 de febrero de 2026',
        '$ 129.900',
        'Pagada',
        '15 de enero de 2026',
        'Pago manual',
      ]);
    });

    it('says when there are no payments yet', async () => {
      await render();

      expect(text()).toContain('Todavía no hay pagos registrados.');
      expect(element.querySelector('nz-table')).toBeNull();
    });
  });

  describe('events', () => {
    it('lists the events newest first with their actor', async () => {
      const events = [
        anEvent({ type: 'trial_started', occurredAt: '2026-01-02T12:00:00Z', actor: 'sistema' }),
        anEvent({
          type: 'trial_extended',
          occurredAt: '2026-01-05T12:00:00Z',
          actor: 'owner',
          detail: '+7 días',
        }),
      ];

      await render(aDetail({ events }));

      const items = Array.from(element.querySelectorAll('.event')).map((item) =>
        (item.textContent ?? '').replace(/\s+/g, ' ').trim(),
      );
      expect(items[0]).toContain('Prueba extendida');
      expect(items[0]).toContain('owner');
      expect(items[0]).toContain('+7 días');
      expect(items[1]).toContain('Prueba iniciada');
    });

    it('says when there are no events', async () => {
      await render(aDetail({ events: [] }));

      expect(text()).toContain('Todavía no hay movimientos.');
    });

    it('shows no review warning when every payment is normal', async () => {
      await render();

      expect(element.querySelector('nz-alert[role="alert"]')).toBeNull();
      expect(element.querySelector('.event--review')).toBeNull();
    });

    it('warns prominently about duplicate and short payments', async () => {
      const events = [
        anEvent({ type: 'duplicate_payment', detail: 'Dos pagos del mismo periodo' }),
        anEvent({ type: 'short_payment', detail: 'Pagó $ 50.000' }),
        anEvent({ type: 'manual_payment' }),
      ];

      await render(aDetail({ events }));

      const warning = element.querySelector('.ant-alert-warning');
      expect(warning?.textContent).toContain('Hay pagos que requieren revisión manual');
      expect(warning?.textContent).toContain('2 movimiento(s)');
      expect(element.querySelectorAll('.event--review')).toHaveLength(2);
      expect(text()).toContain('Pago duplicado: revisar y devolver a mano');
      expect(text()).toContain('Pago incompleto: revisar a mano');
    });
  });
});
