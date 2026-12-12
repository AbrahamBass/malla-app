import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { provideBookingsTesting, TEST_TODAY } from '../../testing/provide-bookings-testing';
import { CalendarBoard } from './calendar-board';

describe('CalendarBoard', () => {
  let fixture: ComponentFixture<CalendarBoard>;
  let element: HTMLElement;
  let state: BookingCalendarState;

  const title = (): string => element.querySelector('.toolbar__title')?.textContent?.trim() ?? '';
  const button = (text: string): HTMLButtonElement =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('.toolbar button')).find(
      (candidate) =>
        candidate.textContent?.trim() === text || candidate.getAttribute('aria-label') === text,
    )!;
  const radio = (text: string): HTMLInputElement =>
    Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-radio-button]'))
      .find((label) => label.textContent?.trim() === text)!
      .querySelector('input')!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [CalendarBoard],
      providers: [provideBookingsTesting()],
    });
    state = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(CalendarBoard);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the reservations title', () => {
    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe('Reservas');
  });

  it('starts showing the current week', () => {
    expect(title()).toBe('5 oct – 11 oct 2026');
    expect(radio('Semana').checked).toBe(true);
  });

  it('shows the full date in day mode', async () => {
    radio('Día').click();
    await settle();

    expect(state.mode()).toBe('day');
    expect(title()).toBe('Jueves, 8 de octubre de 2026');
  });

  it('goes back to week mode', async () => {
    radio('Día').click();
    await settle();

    radio('Semana').click();
    await settle();

    expect(state.mode()).toBe('week');
  });

  it('moves to the next and previous week', async () => {
    button('Siguiente').click();
    await settle();
    expect(title()).toBe('12 oct – 18 oct 2026');

    button('Anterior').click();
    button('Anterior').click();
    await settle();
    expect(title()).toBe('28 sept – 4 oct 2026');
  });

  it('moves day by day in day mode', async () => {
    radio('Día').click();
    await settle();

    button('Siguiente').click();
    await settle();

    expect(state.selectedDate()).toBe('2026-10-09');
  });

  it('returns to today', async () => {
    button('Siguiente').click();
    await settle();

    button('Hoy').click();
    await settle();

    expect(state.selectedDate()).toBe('2026-10-08');
    expect(title()).toBe('5 oct – 11 oct 2026');
  });

  it('renders the booking grid', () => {
    expect(element.querySelector('app-booking-grid')).not.toBeNull();
  });

  it('shows a skeleton while the data loads', async () => {
    const loading = TestBed.inject(BookingCalendarState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
