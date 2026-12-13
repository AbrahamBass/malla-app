import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Session } from '../../../../core/session/session';
import { aSession } from '../../../../core/session/testing';
import { UserRole } from '../../../../core/session/user-session';
import { POLL_INTERVAL_MS } from '../../application/payment-state';
import {
  aBlockedSubscription,
  aCharge,
  aPaidSubscription,
  anInvoice,
  aSubscription,
} from '../../testing/a-subscription';
import { FakeSubscriptionRepository } from '../../testing/fake-subscription-repository';
import { provideSubscriptionTesting } from '../../testing/provide-subscription-testing';
import { SubscriptionPage } from './subscription-page';

describe('SubscriptionPage', () => {
  let repository: FakeSubscriptionRepository;
  let fixture: ComponentFixture<SubscriptionPage>;
  let element: HTMLElement;

  const text = (): string => element.textContent ?? '';
  const cardTitles = (): (string | undefined)[] =>
    Array.from(element.querySelectorAll('.ant-card-head-title')).map((title) =>
      title.textContent?.trim(),
    );
  const qr = (): HTMLImageElement | null => element.querySelector('img');
  const alerts = (): string[] =>
    Array.from(element.querySelectorAll('nz-alert')).map((alert) => alert.textContent ?? '');
  const buttonNamed = (label: string): HTMLButtonElement | undefined =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  function create(role: UserRole): void {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [SubscriptionPage],
      providers: provideSubscriptionTesting(repository),
    });
    TestBed.inject(Session).start(aSession(role));
    fixture = TestBed.createComponent(SubscriptionPage);
    element = fixture.nativeElement;
  }

  async function render(role: UserRole = 'admin'): Promise<void> {
    create(role);
    await settle();
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    repository = new FakeSubscriptionRepository();
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('shows a skeleton while the subscription loads', async () => {
    create('admin');

    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();
    await settle();
    expect(element.querySelector('nz-skeleton')).toBeNull();
  });

  it('explains when the subscription cannot be loaded and offers to retry', async () => {
    repository.isDown = true;
    await render();

    expect(text()).toContain('No fue posible cargar tu suscripción.');

    repository.isDown = false;
    buttonNamed('Reintentar')?.click();
    await settle();

    expect(text()).toContain('Plan Malla');
  });

  describe('trial', () => {
    beforeEach(() => {
      repository.subscription = aSubscription({ access: 'trial', daysLeft: 10 });
    });

    it('shows the plan with its monthly price', async () => {
      await render();

      expect(text()).toContain('Plan Malla');
      expect(text()).toContain('$129.900');
      expect(text()).toContain('al mes');
    });

    it('tags the state in blue', async () => {
      await render();

      const tag = element.querySelector('nz-tag');
      expect(tag?.textContent?.trim()).toBe('Prueba gratis');
      expect(tag?.classList.contains('ant-tag-blue')).toBe(true);
    });

    it('shows the day the trial ends and the days left', async () => {
      await render();

      expect(text()).toContain('Prueba gratis hasta');
      expect(text()).toContain('16 de enero de 2026');
      expect(text()).toContain('10 días');
    });

    it('lists the status, the payment and the history for an administrator', async () => {
      await render();

      expect(cardTitles()).toEqual(['Tu suscripción', 'Pagar mensualidad', 'Historial de pagos']);
    });

    it('shows no blocked notice', async () => {
      await render();

      expect(alerts().some((alert) => alert.includes('Tu suscripción está'))).toBe(false);
    });
  });

  describe('paid month', () => {
    beforeEach(() => {
      repository.subscription = aPaidSubscription({ daysLeft: 20, canPay: false });
    });

    it('tags the state in green with the day the month is paid until', async () => {
      await render();

      const tag = element.querySelector('nz-tag');
      expect(tag?.textContent?.trim()).toBe('Al día');
      expect(tag?.classList.contains('ant-tag-green')).toBe(true);
      expect(text()).toContain('Pagada hasta');
      expect(text()).toContain('16 de febrero de 2026');
    });

    it('does not ask for a payment nor request a charge', async () => {
      await render();

      expect(cardTitles()).not.toContain('Pagar mensualidad');
      expect(repository.chargeCalls).toBe(0);
    });
  });

  describe('grace period', () => {
    beforeEach(() => {
      repository.subscription = aSubscription({ access: 'grace', daysLeft: 3, hasPaid: true });
    });

    it('tags the state in orange with the days left to pay', async () => {
      await render();

      const tag = element.querySelector('nz-tag');
      expect(tag?.textContent?.trim()).toBe('Pago pendiente');
      expect(tag?.classList.contains('ant-tag-orange')).toBe(true);
      expect(text()).toContain('Días para pagar');
      expect(text()).toContain('3 días');
      expect(text()).toContain('21 de enero de 2026');
    });

    it('still lets the administrator pay', async () => {
      await render();

      expect(cardTitles()).toContain('Pagar mensualidad');
      expect(qr()).not.toBeNull();
    });
  });

  describe('blocked for non payment', () => {
    beforeEach(() => {
      repository.subscription = aBlockedSubscription({ blockReason: 'unpaid' });
    });

    it('shows a prominent notice that the subscription expired', async () => {
      await render();

      const notice = element.querySelector('nz-alert[role="alert"]');
      expect(notice?.textContent).toContain('Tu suscripción está vencida');
      expect(notice?.querySelector('.ant-alert-error')).not.toBeNull();
    });

    it('invites the administrator to pay and to get in touch', async () => {
      await render();

      expect(text()).toContain('Paga la mensualidad para recuperar el acceso');
      expect(text()).toContain('Contáctanos');
    });

    it('keeps the QR available to the administrator', async () => {
      await render();

      expect(qr()).not.toBeNull();
      expect(element.querySelector('.ant-tag-red')?.textContent?.trim()).toBe('Vencida');
    });

    it('asks a receptionist to tell the administrator and offers no payment', async () => {
      await render('receptionist');

      expect(text()).toContain('Pídele al administrador que pague la mensualidad');
      expect(qr()).toBeNull();
      expect(repository.chargeCalls).toBe(0);
    });
  });

  describe('blocked by the platform', () => {
    it('shows the contact message instead of the QR when suspended', async () => {
      repository.subscription = aBlockedSubscription({
        status: 'suspended',
        blockReason: 'suspended',
        canPay: false,
      });

      await render();

      expect(element.querySelector('nz-alert[role="alert"]')?.textContent).toContain(
        'Tu suscripción está suspendida',
      );
      expect(text()).toContain('Para reactivarla necesitas hablar con nosotros.');
      expect(text()).toContain('Contáctanos');
      expect(qr()).toBeNull();
      expect(cardTitles()).not.toContain('Pagar mensualidad');
      expect(repository.chargeCalls).toBe(0);
    });

    it('shows the contact message instead of the QR when canceled', async () => {
      repository.subscription = aBlockedSubscription({
        status: 'canceled',
        blockReason: 'canceled',
        canPay: false,
      });

      await render();

      expect(element.querySelector('nz-alert[role="alert"]')?.textContent).toContain(
        'Tu suscripción está cancelada',
      );
      expect(qr()).toBeNull();
    });

    it('does not offer a QR even when the API says it can be paid', async () => {
      repository.subscription = aBlockedSubscription({
        status: 'suspended',
        blockReason: 'suspended',
        canPay: true,
      });

      await render();

      expect(repository.chargeCalls).toBe(0);
    });
  });

  describe('receptionist', () => {
    beforeEach(() => {
      repository.subscription = aSubscription({ access: 'grace', daysLeft: 2 });
    });

    it('sees the status only', async () => {
      await render('receptionist');

      expect(cardTitles()).toEqual(['Tu suscripción']);
      expect(text()).toContain('Pago pendiente');
    });

    it('is told that the administrator pays', async () => {
      await render('receptionist');

      expect(text()).toContain(
        'El pago de la mensualidad lo realiza el administrador del negocio.',
      );
    });

    it('never gets the QR nor the invoices', async () => {
      await render('receptionist');

      expect(qr()).toBeNull();
      expect(repository.chargeCalls).toBe(0);
      expect(repository.invoiceCalls).toBe(0);
    });
  });

  describe('charge', () => {
    beforeEach(() => {
      repository.subscription = aSubscription({ access: 'trial', daysLeft: 3 });
    });

    it('requests the charge when the page opens', async () => {
      await render();

      expect(repository.chargeCalls).toBe(1);
    });

    it('shows the QR image with the amount and the period it covers', async () => {
      await render();

      expect(qr()?.getAttribute('src')).toBe('data:image/png;base64,QR');
      expect(qr()?.getAttribute('alt')).toBe('Código QR para pagar la mensualidad');
      expect(text()).toContain('$129.900');
      expect(text()).toContain('Cubre del 16 de enero al 16 de febrero');
    });

    it('shows when the QR expires', async () => {
      await render();

      expect(text()).toContain('El QR vence el 10 de enero a las');
    });

    it('shows the Bre-B key when the charge has one', async () => {
      repository.chargeToIssue = aCharge({ brebKey: '@malla-pagos' });

      await render();

      expect(text()).toContain('llave Bre-B');
      expect(text()).toContain('@malla-pagos');
    });

    it('does not mention a Bre-B key when the charge has none', async () => {
      await render();

      expect(text()).not.toContain('Bre-B');
    });

    it('shows no image when the charge has no QR', async () => {
      repository.chargeToIssue = aCharge({ qr: null, brebKey: '@malla-pagos' });

      await render();

      expect(qr()).toBeNull();
      expect(text()).toContain('@malla-pagos');
    });

    it.each([
      ['SUBSCRIPTION_NOT_RENEWABLE', 'Ya pagaste el próximo mes'],
      ['SUBSCRIPTION_SUSPENDED', 'Tu suscripción está suspendida'],
      ['SUBSCRIPTION_CANCELED', 'Tu suscripción está cancelada'],
      ['AMOUNT_NOT_CHARGEABLE', 'No se puede cobrar la mensualidad'],
      ['PAYMENT_PROVIDER_ERROR', 'No fue posible generar el cobro'],
      ['PLATFORM_PAYMENTS_NOT_CONFIGURED', 'todavía no están disponibles'],
      ['SOMETHING_ELSE', 'No fue posible completar la acción'],
    ])('explains the charge error %s', async (code, message) => {
      repository.rejection = code;

      await render();

      expect(alerts().join(' ')).toContain(message);
      expect(qr()).toBeNull();
    });

    it('lets the administrator try again after a charge error', async () => {
      repository.rejection = 'PAYMENT_PROVIDER_ERROR';
      await render();

      repository.rejection = null;
      buttonNamed('Intentar de nuevo')?.click();
      await settle();

      expect(qr()).not.toBeNull();
      expect(repository.chargeCalls).toBe(2);
    });

    it('does not poll when the charge failed', async () => {
      repository.rejection = 'PAYMENT_PROVIDER_ERROR';
      await render();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);

      expect(repository.verifyCalls).toBe(0);
    });
  });

  describe('Ya pagué', () => {
    beforeEach(async () => {
      repository.subscription = aSubscription({ access: 'trial', daysLeft: 3 });
      await render();
    });

    it('shows loading while the payment is checked', () => {
      buttonNamed('Ya pagué')?.click();
      fixture.detectChanges();

      expect(buttonNamed('Ya pagué')?.classList.contains('ant-btn-loading')).toBe(true);
    });

    it('stops loading once the check ends', async () => {
      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(buttonNamed('Ya pagué')?.classList.contains('ant-btn-loading')).toBe(false);
    });

    it('gently says the payment is not visible yet', async () => {
      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(text()).toContain('Aún no vemos el pago');
      expect(qr()).not.toBeNull();
    });

    it('confirms the payment and shows the new state', async () => {
      repository.paidSubscription = aPaidSubscription({ canPay: false });

      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(alerts().join(' ')).toContain(
        '¡Pago recibido! Tu suscripción está al día hasta el 16 de febrero de 2026.',
      );
      expect(element.querySelector('.ant-tag-green')?.textContent?.trim()).toBe('Al día');
      expect(text()).not.toContain('Aún no vemos el pago');
    });

    it('hides the QR once the payment is confirmed', async () => {
      repository.paidSubscription = aPaidSubscription({ canPay: false });

      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(qr()).toBeNull();
      expect(cardTitles()).not.toContain('Pagar mensualidad');
    });

    it('reloads the history after the payment is confirmed', async () => {
      repository.paidSubscription = aPaidSubscription({ canPay: false });
      const before = repository.invoiceCalls;

      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(repository.invoiceCalls).toBe(before + 1);
    });

    it('explains when the check fails', async () => {
      repository.rejection = 'PAYMENT_PROVIDER_ERROR';

      buttonNamed('Ya pagué')?.click();
      await settle();

      expect(alerts().join(' ')).toContain('No fue posible generar el cobro');
    });
  });

  describe('automatic confirmation', () => {
    beforeEach(async () => {
      repository.subscription = aSubscription({ access: 'trial', daysLeft: 3 });
      await render();
    });

    it('checks the payment every 15 seconds while the QR is shown', async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);

      expect(repository.verifyCalls).toBe(2);
    });

    it('does not bother the person while the payment has not arrived', async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(text()).not.toContain('Aún no vemos el pago');
    });

    it('confirms the payment by itself and stops checking', async () => {
      repository.paidSubscription = aPaidSubscription({ canPay: false });

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3);

      expect(alerts().join(' ')).toContain('¡Pago recibido!');
      expect(repository.verifyCalls).toBe(1);
    });

    it('stops checking when the page is destroyed', async () => {
      fixture.destroy();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3);

      expect(repository.verifyCalls).toBe(0);
    });
  });

  describe('invoice history', () => {
    it('lists the invoices of the business', async () => {
      repository.invoiceList = [
        anInvoice({ sequence: 2, status: 'pending', paidAt: null, method: null }),
        anInvoice({ id: 'inv-0', sequence: 1, method: 'manual' }),
      ];

      await render();

      const rows = Array.from(element.querySelectorAll('nz-table tbody tr')).map((row) =>
        Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim()),
      );
      expect(rows).toEqual([
        ['2', '16 de enero al 16 de febrero', '$129.900', 'Pendiente', '—', '—'],
        [
          '1',
          '16 de enero al 16 de febrero',
          '$129.900',
          'Pagada',
          '15 de enero de 2026',
          'Pago manual',
        ],
      ]);
    });

    it('shows the Factus Pay method', async () => {
      repository.invoiceList = [anInvoice({ method: 'factus' })];

      await render();

      expect(text()).toContain('Factus Pay');
    });

    it('tells when there are no payments yet', async () => {
      await render();

      expect(text()).toContain('Todavía no hay pagos registrados.');
    });

    it('explains when the history cannot be loaded', async () => {
      repository.invoicesAreDown = true;

      await render();

      expect(text()).toContain('No fue posible cargar el historial de pagos.');
    });
  });
});
