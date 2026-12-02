import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { Booking } from '../../domain/booking';
import { aBooking } from '../../testing/builders';
import { aWeek, provideBookingsTesting, TEST_TODAY } from '../../testing/provide-bookings-testing';
import { BookingGrid } from './booking-grid';

describe('BookingGrid', () => {
  let fixture: ComponentFixture<BookingGrid>;
  let element: HTMLElement;
  let state: BookingCalendarState;

  const mondayMorning = aBooking({ id: 'a', date: '2026-10-05', from: '10:00', to: '11:00' });
  const thursdayCourtOne = aBooking({ id: 'b', date: '2026-10-08', from: '18:00', to: '19:00' });
  const thursdayCourtTwo = aBooking({
    id: 'c',
    date: '2026-10-08',
    courtId: 'court-2',
    from: '18:30',
    to: '19:30',
  });
  const nextWeek = aBooking({ id: 'd', date: '2026-10-15' });

  const describeHead = (head: Element): string =>
    Array.from(head.querySelectorAll('.head__title, .head__subtitle'))
      .map((part) => part.textContent?.trim())
      .join(' ');
  const heads = (): string[] => Array.from(element.querySelectorAll('.head')).map(describeHead);
  const columns = (): HTMLElement[] => Array.from(element.querySelectorAll('.column'));
  const blocksIn = (column: HTMLElement): HTMLElement[] =>
    Array.from(column.querySelectorAll('app-booking-block'));

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(
    bookings: readonly Booking[] = [mondayMorning, thursdayCourtOne, thursdayCourtTwo, nextWeek],
    week = aWeek(),
  ): Promise<void> {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [BookingGrid],
      providers: [provideBookingsTesting({ bookings, week })],
    });
    state = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(BookingGrid);
    element = fixture.nativeElement;
    await settle();
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows one column per day of the week in week mode', async () => {
    await render();

    expect(heads()).toEqual(['Lun 5', 'Mar 6', 'Mié 7', 'Jue 8', 'Vie 9', 'Sáb 10', 'Dom 11']);
  });

  it('highlights today', async () => {
    await render();

    const todayHeads = Array.from(element.querySelectorAll('.head--today')).map(describeHead);

    expect(todayHeads).toEqual(['Jue 8']);
  });

  it('shows only the bookings of the visible week', async () => {
    await render();

    expect(element.querySelectorAll('app-booking-block')).toHaveLength(3);
    expect(blocksIn(columns()[0])).toHaveLength(1);
    expect(blocksIn(columns()[3])).toHaveLength(2);
  });

  it('shows one column per visible court in day mode', async () => {
    await render();

    state.setMode('day');
    await settle();

    expect(heads()).toEqual(['Cancha 1 Fútbol', 'Cancha 2 Fútbol']);
    expect(blocksIn(columns()[0])).toHaveLength(1);
    expect(blocksIn(columns()[1])).toHaveLength(1);
  });

  it('shows only the courts that are visible in day mode', async () => {
    await render();
    state.setMode('day');

    state.showOnlyCourt('court-2');
    await settle();

    expect(heads()).toEqual(['Cancha 2 Fútbol']);
  });

  it('lists the hours of the availability schedule', async () => {
    const closed = { isActive: false };
    await render(
      [],
      aWeek({
        monday: { opensAt: '09:00', closesAt: '12:00' },
        tuesday: closed,
        wednesday: closed,
        thursday: closed,
        friday: closed,
        saturday: closed,
      }),
    );

    const labels = Array.from(element.querySelectorAll('.gutter__label')).map((label) =>
      label.textContent?.trim(),
    );

    expect(labels).toEqual(['09:00', '10:00', '11:00']);
  });

  it('positions a booking proportionally to the visible hours', async () => {
    await render();

    const block = blocksIn(columns()[0])[0];

    expect(parseFloat(block.style.top)).toBeCloseTo((120 / 840) * 100, 2);
    expect(parseFloat(block.style.height)).toBeCloseTo((60 / 840) * 100, 2);
  });

  it('places simultaneous bookings of the same day side by side', async () => {
    await render();

    const [first, second] = blocksIn(columns()[3]);

    expect([first.style.left, first.style.width]).toEqual(['0%', '50%']);
    expect([second.style.left, second.style.width]).toEqual(['50%', '50%']);
  });

  it('shows the court name inside the blocks only in week mode', async () => {
    await render();
    expect(element.querySelector('.block__court')).not.toBeNull();

    state.setMode('day');
    await settle();

    expect(element.querySelector('.block__court')).toBeNull();
  });

  it('shades the whole column of a closed day', async () => {
    await render();

    const sunday = columns()[6];
    const closed = sunday.querySelectorAll<HTMLElement>('.column__closed');

    expect(closed).toHaveLength(1);
    expect(closed[0].style.height).toBe('100%');
  });

  it('shades the hours outside the opening hours of a day', async () => {
    await render([], aWeek({ tuesday: { opensAt: '10:00', closesAt: '20:00' } }));

    const tuesday = columns()[1];
    const parts = Array.from(tuesday.querySelectorAll<HTMLElement>('.column__closed'));

    expect(parts).toHaveLength(2);
    expect(parseFloat(parts[0].style.height)).toBeCloseTo((120 / 840) * 100, 2);
  });

  it('does not shade a day that is open during the whole range', async () => {
    await render();

    expect(columns()[0].querySelectorAll('.column__closed')).toHaveLength(0);
  });

  it('asks to select a court when none is visible', async () => {
    await render();

    state.hideAllCourts();
    await settle();

    expect(element.querySelector('.empty')?.textContent).toContain(
      'Selecciona al menos una cancha',
    );
    expect(element.querySelector('.grid')).toBeNull();
  });

  it('keeps the grid when the week has no bookings', async () => {
    await render([]);

    expect(element.querySelector('.grid')).not.toBeNull();
    expect(element.querySelectorAll('app-booking-block')).toHaveLength(0);
  });

  it('opens the booking when a block is clicked', async () => {
    await render();

    element.querySelector<HTMLButtonElement>('app-booking-block button')!.click();

    expect(state.openedBooking()).toEqual(mondayMorning);
  });

  it('shows the court color on each court header in day mode', async () => {
    await render();
    state.setMode('day');
    await settle();

    const colors = Array.from(element.querySelectorAll<HTMLElement>('.head__color')).map(
      (color) => color.style.backgroundColor,
    );

    expect(colors).toEqual(['var(--court-color-1)', 'var(--court-color-2)']);
  });

  it('ignores bookings of unknown courts', async () => {
    await render([aBooking({ id: 'x', courtId: 'court-9', date: '2026-10-08' })]);
    state.showAllCourts();
    await settle();

    expect(element.querySelectorAll('app-booking-block')).toHaveLength(0);
  });
});
