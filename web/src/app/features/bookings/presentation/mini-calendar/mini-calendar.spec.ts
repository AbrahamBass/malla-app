import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { aBooking } from '../../testing/builders';
import { provideBookingsTesting, TEST_TODAY } from '../../testing/provide-bookings-testing';
import { MiniCalendar } from './mini-calendar';

describe('MiniCalendar', () => {
  let fixture: ComponentFixture<MiniCalendar>;
  let element: HTMLElement;
  let state: BookingCalendarState;

  const cell = (day: number): HTMLElement =>
    Array.from(element.querySelectorAll<HTMLElement>('td.ant-picker-cell-in-view')).find(
      (td) => td.querySelector('.day')?.textContent?.trim() === String(day),
    )!;
  const selectedDays = (): string[] =>
    Array.from(element.querySelectorAll('.day--selected')).map(
      (day) => day.textContent?.trim() ?? '',
    );
  const title = (): string => element.querySelector('.header__title')?.textContent?.trim() ?? '';
  const button = (label: string): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [MiniCalendar],
      providers: [
        provideBookingsTesting({
          bookings: [aBooking({ date: '2026-10-13' }), aBooking({ id: 'b', date: '2026-10-21' })],
        }),
      ],
    });
    state = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(MiniCalendar);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the month of the selected date', () => {
    expect(title()).toBe('Octubre de 2026');
  });

  it('highlights the whole selected week in week mode', () => {
    expect(selectedDays()).toEqual(['5', '6', '7', '8', '9', '10', '11']);
  });

  it('marks where the highlighted week starts and ends', () => {
    expect(element.querySelectorAll('.day--start')).toHaveLength(1);
    expect(element.querySelector('.day--start')?.textContent?.trim()).toBe('5');
    expect(element.querySelector('.day--end')?.textContent?.trim()).toBe('11');
  });

  it('highlights a single day in day mode', async () => {
    state.setMode('day');
    await settle();

    expect(selectedDays()).toEqual(['8']);
  });

  it('selects the whole week of the clicked day in week mode', async () => {
    cell(15).click();
    await settle();

    expect(state.selectedDate()).toBe('2026-10-15');
    expect(state.dates()[0]).toBe('2026-10-12');
    expect(selectedDays()).toEqual(['12', '13', '14', '15', '16', '17', '18']);
  });

  it('selects only the clicked day in day mode', async () => {
    state.setMode('day');
    await settle();

    cell(15).click();
    await settle();

    expect(state.dates()).toEqual(['2026-10-15']);
    expect(selectedDays()).toEqual(['15']);
  });

  it('moves month by month without changing the selection', async () => {
    button('Mes siguiente').click();
    await settle();
    expect(title()).toBe('Noviembre de 2026');

    button('Mes anterior').click();
    button('Mes anterior').click();
    await settle();
    expect(title()).toBe('Septiembre de 2026');
    expect(state.selectedDate()).toBe('2026-10-08');
  });

  it('follows the selected date when it changes month', async () => {
    state.selectDate('2026-12-02');
    await settle();

    expect(title()).toBe('Diciembre de 2026');
  });

  it('marks today', () => {
    expect(element.querySelector('.day--today')?.textContent?.trim()).toBe('8');
  });

  it('marks the days that have bookings', () => {
    const booked = Array.from(element.querySelectorAll('.day--booked')).map((day) =>
      day.textContent?.trim(),
    );

    expect(booked).toEqual(['13', '21']);
  });

  it('only marks the bookings of the visible courts', async () => {
    state.hideAllCourts();
    await settle();

    expect(element.querySelectorAll('.day--booked')).toHaveLength(0);
  });
});
