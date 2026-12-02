import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { aBooking } from '../../testing/builders';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { BookingDetail } from './booking-detail';

describe('BookingDetail', () => {
  let fixture: ComponentFixture<BookingDetail>;
  let state: BookingCalendarState;

  const body = (): string =>
    document.body.querySelector('.ant-modal-body')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const closeButton = (): HTMLButtonElement | null =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary');

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [BookingDetail],
      providers: [provideBookingsTesting()],
    });
    state = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(BookingDetail);
    await settle();
  });

  it('shows nothing while no booking is opened', () => {
    expect(body()).toBe('');
  });

  it('shows the details of the opened booking', async () => {
    state.openBooking(
      aBooking({
        customerName: 'Ana Torres',
        date: '2026-10-08',
        from: '18:00',
        to: '19:30',
        total: 120000,
        status: 'pending',
      }),
    );
    await settle();

    expect(body()).toContain('Cliente Ana Torres');
    expect(body()).toContain('Cancha Cancha 1 · Fútbol');
    expect(body()).toContain('Fecha jueves 8 de octubre de 2026');
    expect(body()).toContain('Horario 18:00 – 19:30');
    expect(body()).toContain('Total $ 120.000');
    expect(body()).toContain('Estado Pendiente');
  });

  it('has a title for the dialog', async () => {
    state.openBooking(aBooking());
    await settle();

    expect(document.body.querySelector('.ant-modal-title')?.textContent?.trim()).toBe(
      'Detalle de la reserva',
    );
  });

  it('closes the detail with the close button', async () => {
    state.openBooking(aBooking());
    await settle();

    closeButton()!.click();
    await settle();

    expect(state.openedBooking()).toBeNull();
  });

  it('only offers the close action', async () => {
    state.openBooking(aBooking());
    await settle();

    expect(document.body.querySelectorAll('.ant-modal-footer button')).toHaveLength(1);
    expect(closeButton()?.textContent?.trim()).toBe('Cerrar');
  });
});
