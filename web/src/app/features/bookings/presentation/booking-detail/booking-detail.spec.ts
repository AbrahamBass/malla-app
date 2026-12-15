import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { BookingDetail as BookingDetailModel } from '../../domain/booking-detail';
import { BookingRepository } from '../../domain/booking-repository';
import { aBooking, aBookingDetail, aPayment } from '../../testing/builders';
import { FakeBookingRepository } from '../../testing/fake-booking-repository';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { confirmDialogConfirmButton } from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { provideConfirmDialogTesting } from '../../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { BookingDetail } from './booking-detail';

describe('BookingDetail', () => {
  let fixture: ComponentFixture<BookingDetail>;
  let calendar: BookingCalendarState;
  let repository: FakeBookingRepository;

  const modal = (): HTMLElement | null => document.body.querySelector('.ant-modal');
  const text = (): string => modal()?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const footer = (): HTMLElement | null => document.body.querySelector('.ant-modal-footer');
  const buttonWith = (label: string): HTMLButtonElement | null =>
    Array.from(document.body.querySelectorAll<HTMLButtonElement>('.ant-modal button')).find(
      (button) => button.textContent?.trim() === label,
    ) ?? null;
  const amountInput = (): HTMLInputElement | null =>
    document.body.querySelector<HTMLInputElement>('#payment-amount');
  const methodOption = (label: string): HTMLButtonElement | null =>
    Array.from(document.body.querySelectorAll<HTMLButtonElement>('button[role="radio"]')).find(
      (button) => button.textContent?.trim() === label,
    ) ?? null;

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      TestBed.tick();
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  async function open(
    detail: Partial<BookingDetailModel> = {},
    status: BookingDetailModel['status'] = 'confirmed',
  ): Promise<void> {
    repository.setDetail(aBookingDetail({ id: 'a', status, ...detail }));
    calendar.openBooking(aBooking({ id: 'a', status, ...detail }));
    await settle();
  }

  async function type(value: string): Promise<void> {
    const input = amountInput();
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    await settle();
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    TestBed.configureTestingModule({
      imports: [BookingDetail],
      providers: [provideBookingsTesting(), provideConfirmDialogTesting()],
    });
    repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    calendar = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(BookingDetail);
    await settle();
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
    vi.useRealTimers();
  });

  it('shows nothing while no booking is opened', () => {
    expect(modal()).toBeNull();
  });

  it('has a title for the dialog', async () => {
    await open();

    expect(document.body.querySelector('.ant-modal-title')?.textContent?.trim()).toBe(
      'Detalle de la reserva',
    );
  });

  it('shows who booked and how to reach them', async () => {
    await open({ customerName: 'Ana Torres', customerPhone: '3001234567' });

    expect(text()).toContain('Ana Torres');
    expect(text()).toContain('3001234567');
  });

  it('shows the court, the date and the hours', async () => {
    await open({ date: '2026-10-08', from: '18:00', to: '19:30' });

    expect(text()).toContain('Cancha 1 · Fútbol');
    expect(text()).toContain('jueves');
    expect(text()).toContain('6:00 PM – 7:30 PM');
  });

  it('shows the status as a colored tag', async () => {
    await open({}, 'pending');

    const tag = modal()?.querySelector('app-booking-status-tag nz-tag');

    expect(tag?.textContent?.trim()).toBe('Pendiente');
    expect(tag?.classList.contains('ant-tag-warning')).toBe(true);
  });

  it('shows a skeleton while the payments load', async () => {
    let resolve: (detail: BookingDetailModel) => void = () => undefined;
    repository.detail = () => new Promise((done) => (resolve = done));
    calendar.openBooking(aBooking({ id: 'a' }));
    await settle();

    expect(modal()?.querySelector('.ant-skeleton')).not.toBeNull();

    resolve(aBookingDetail({ id: 'a' }));
    await settle();

    expect(modal()?.querySelector('.ant-skeleton')).toBeNull();
  });

  it('keeps the booking visible and explains a failed load', async () => {
    repository.detailRejection = 'UNKNOWN';
    calendar.openBooking(aBooking({ id: 'a', customerName: 'Ana Torres' }));
    await settle();

    expect(text()).toContain('Ana Torres');
    expect(text()).toContain('No fue posible completar la acción');
  });

  it('loads again when retrying', async () => {
    repository.detailRejection = 'UNKNOWN';
    calendar.openBooking(aBooking({ id: 'a' }));
    await settle();
    repository.detailRejection = null;

    buttonWith('Reintentar')?.click();
    await settle();

    expect(text()).not.toContain('No fue posible completar la acción');
    expect(text()).toContain('Pagos');
  });

  describe('a class hold', () => {
    async function openClass(): Promise<void> {
      repository.setDetail(
        aBookingDetail({ id: 'a', total: 80000, paidAmount: 0, pendingAmount: 80000 }),
      );
      calendar.openBooking(aBooking({ id: 'a', status: 'confirmed', isClass: true }));
      await settle();
    }

    it('explains that it is managed from Clases', async () => {
      await openClass();

      expect(text()).toContain('Esta reserva es una clase: gestiónala desde Clases');
    });

    it('does not show the notice for a regular booking', async () => {
      await open();

      expect(text()).not.toContain('gestiónala desde Clases');
    });

    it('hides the status change actions', async () => {
      await openClass();

      expect(buttonWith('Cancelar reserva')).toBeNull();
      expect(buttonWith('Asistió · Finalizar')).toBeNull();
      expect(buttonWith('No asistió')).toBeNull();
      expect(buttonWith('Cerrar')).not.toBeNull();
    });

    it('keeps the payments read only', async () => {
      await openClass();

      expect(text()).toContain('Pagos');
      expect(buttonWith('Registrar pago')).toBeNull();
    });
  });

  describe('payments', () => {
    it('shows how much is paid, the total and what is pending', async () => {
      await open({ total: 80000, paidAmount: 30000, pendingAmount: 50000 });

      expect(text()).toContain('Pagado $ 30.000 de $ 80.000');
      expect(text()).toContain('Pendiente $ 50.000');
      expect(modal()?.querySelector('nz-progress')).not.toBeNull();
    });

    it('says the booking is fully paid', async () => {
      await open({ total: 80000, paidAmount: 80000, pendingAmount: 0 });

      expect(text()).toContain('Pago completo');
      expect(text()).not.toContain('Pendiente $');
    });

    it('lists each registered payment with its method, amount and status', async () => {
      await open({
        paidAmount: 30000,
        pendingAmount: 50000,
        payments: [
          aPayment({ id: 'p1', method: 'cash', amount: 30000, status: 'paid' }),
          aPayment({ id: 'p2', method: 'card_terminal', amount: 10000, status: 'needs_review' }),
        ],
      });

      const rows = Array.from(modal()?.querySelectorAll('.payment__row') ?? []).map((row) =>
        row.textContent?.replace(/\s+/g, ' ').trim(),
      );

      expect(rows).toEqual(['Efectivo$ 30.000 Pagado', 'Datáfono$ 10.000 Revisar']);
    });

    it('offers the QR of a transfer that is still pending', async () => {
      await open({
        payments: [
          aPayment({
            id: 'p1',
            method: 'transfer',
            status: 'pending',
            amount: 40000,
            qr: 'data:image/png;base64,AAAA',
            brebKey: '@llave',
          }),
        ],
      });

      expect(text()).toContain('Pendiente por pago');
      expect(buttonWith('Ver QR')).not.toBeNull();
      expect(modal()?.querySelector('app-payment-qr')).toBeNull();
    });

    it('expands the QR with the Bre-B key and a send action that is not available yet', async () => {
      await open({
        payments: [
          aPayment({
            id: 'p1',
            method: 'transfer',
            status: 'pending',
            qr: 'data:image/png;base64,AAAA',
            brebKey: '@llave',
          }),
        ],
      });

      buttonWith('Ver QR')?.click();
      await settle();

      expect(modal()?.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
      expect(text()).toContain('@llave');
      expect(buttonWith('Enviar al cliente')?.disabled).toBe(true);
      expect(buttonWith('Ocultar QR')).not.toBeNull();
    });

    it('does not offer the QR of a payment that was already received', async () => {
      await open({
        payments: [aPayment({ method: 'transfer', status: 'paid', qr: 'data:image/png;base64,A' })],
      });

      expect(buttonWith('Ver QR')).toBeNull();
    });
  });

  describe('registering a payment', () => {
    it('starts with the pending balance as the amount', async () => {
      await open({ total: 80000, paidAmount: 30000, pendingAmount: 50000 });

      expect(amountInput()?.value).toBe('50.000');
    });

    it('registers a cash payment for the pending balance', async () => {
      await open({ total: 80000, pendingAmount: 80000 });

      buttonWith('Registrar pago')?.click();
      await settle();

      expect(repository.paymentsAdded).toEqual([
        { id: 'a', payment: { method: 'cash', amount: 80000 } },
      ]);
      expect(text()).toContain('Pago completo');
    });

    it('registers a partial payment with the card terminal', async () => {
      await open({ total: 80000, pendingAmount: 80000 });

      methodOption('Datáfono')?.click();
      await type('30000');
      buttonWith('Registrar pago')?.click();
      await settle();

      expect(repository.paymentsAdded).toEqual([
        { id: 'a', payment: { method: 'card_terminal', amount: 30000 } },
      ]);
      expect(text()).toContain('Pendiente $ 50.000');
    });

    it('never lets the amount go above the pending balance', async () => {
      await open({ total: 80000, pendingAmount: 50000, paidAmount: 30000 });

      await type('90000');
      buttonWith('Registrar pago')?.click();
      await settle();

      expect(repository.paymentsAdded).toEqual([
        { id: 'a', payment: { method: 'cash', amount: 50000 } },
      ]);
    });

    it('requires at least ten thousand pesos for a transfer', async () => {
      await open({ total: 80000, pendingAmount: 80000 });

      methodOption('Transferencia')?.click();
      await type('3000');

      expect(text()).toContain('La transferencia debe ser de mínimo $ 10.000');
      expect(buttonWith('Generar QR')?.disabled).toBe(true);
    });

    it('shows the QR right away after asking for a transfer', async () => {
      await open({ total: 80000, pendingAmount: 80000 });

      methodOption('Transferencia')?.click();
      await settle();
      buttonWith('Generar QR')?.click();
      await settle();

      expect(modal()?.querySelector('.qr--large img')).not.toBeNull();
      expect(text()).toContain('El cliente escanea el QR para pagar');
      expect(text()).toContain('$ 80.000');
    });

    it('explains the failure reported by the API', async () => {
      await open({ total: 80000, pendingAmount: 80000 });
      repository.rejection = 'PAYMENT_TOO_HIGH';

      buttonWith('Registrar pago')?.click();
      await settle();

      expect(text()).toContain('El pago supera el saldo pendiente de la reserva.');
    });

    it('is not offered once the booking is fully paid', async () => {
      await open({ total: 80000, paidAmount: 80000, pendingAmount: 0 });

      expect(buttonWith('Registrar pago')).toBeNull();
    });

    it.each(['completed', 'cancelled', 'no_show'] as const)(
      'is not offered when the booking is %s',
      async (status) => {
        await open({ pendingAmount: 80000 }, status);

        expect(buttonWith('Registrar pago')).toBeNull();
      },
    );

    it('waits for the customer when a transfer already covers the balance', async () => {
      await open({
        total: 80000,
        pendingAmount: 80000,
        payments: [
          aPayment({
            method: 'transfer',
            status: 'pending',
            amount: 80000,
            createdAt: new Date().toISOString(),
            qr: 'data:image/png;base64,A',
          }),
        ],
      });

      expect(text()).toContain('Hay un cobro por transferencia pendiente que cubre el saldo');
      expect(buttonWith('Registrar pago')).toBeNull();
    });
  });

  describe('actions', () => {
    it('confirms a pending booking with a primary button', async () => {
      await open({}, 'pending');

      expect(buttonWith('Confirmar reserva')?.classList.contains('ant-btn-primary')).toBe(true);
      expect(buttonWith('Cancelar reserva')?.classList.contains('ant-btn-dangerous')).toBe(true);
    });

    it('does not offer to finish a booking that has not started', async () => {
      await open({ date: '2999-01-01' });

      expect(buttonWith('Asistió · Finalizar')).toBeNull();
      expect(buttonWith('Cancelar reserva')).not.toBeNull();
    });

    it('explains what is missing before finishing and disables the button', async () => {
      await open({ date: '2020-01-01', total: 80000, paidAmount: 30000, pendingAmount: 50000 });

      expect(buttonWith('Asistió · Finalizar')?.disabled).toBe(true);
      expect(text()).toContain('Faltan $ 50.000 por pagar para finalizar.');
    });

    it('enables finishing once everything is paid', async () => {
      await open({ date: '2020-01-01', total: 80000, paidAmount: 80000, pendingAmount: 0 });

      expect(buttonWith('Asistió · Finalizar')?.disabled).toBe(false);
      expect(text()).not.toContain('Faltan');
    });

    it('records that the customer attended after confirming', async () => {
      await open({ date: '2020-01-01', total: 80000, paidAmount: 80000, pendingAmount: 0 });

      buttonWith('Asistió · Finalizar')?.click();
      await settle();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();
      await settle();

      expect(repository.changes).toEqual([{ id: 'a', status: 'completed' }]);
      expect(calendar.openedBooking()).toBeNull();
    });

    it('keeps the dialog open and explains why a booking could not be finished', async () => {
      await open({ date: '2020-01-01', total: 80000, paidAmount: 80000, pendingAmount: 0 });
      repository.rejection = 'BOOKING_NOT_PAID';

      buttonWith('Asistió · Finalizar')?.click();
      await settle();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();
      await settle();

      expect(calendar.openedBooking()).not.toBeNull();
      expect(text()).toContain('La reserva debe estar pagada por completo');
    });

    it('closes the detail with the close button', async () => {
      await open();

      buttonWith('Cerrar')?.click();
      await settle();

      expect(calendar.openedBooking()).toBeNull();
    });

    it('keeps the close button in the footer', async () => {
      await open();

      expect(footer()?.textContent).toContain('Cerrar');
    });
  });
});
