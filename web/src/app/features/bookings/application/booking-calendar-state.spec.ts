import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OpeningHours } from '../../../core/opening-hours';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { aBooking, aCourt } from '../testing/builders';
import { aWeek, TEST_TODAY } from '../testing/provide-bookings-testing';
import { BookingCalendarState } from './booking-calendar-state';
import { INITIAL_BOOKINGS, INITIAL_COURTS } from './initial-calendar';
import { BookingRepository } from '../domain/booking-repository';
import { FakeBookingRepository } from '../testing/fake-booking-repository';

describe('BookingCalendarState', () => {
  let state: BookingCalendarState;
  let week: WritableSignal<readonly DaySchedule[]>;

  const thursdayCourtOne = aBooking({ id: 'a', date: '2026-10-08', courtId: 'court-1' });
  const thursdayCourtTwo = aBooking({ id: 'b', date: '2026-10-08', courtId: 'court-2' });
  const fridayCourtOne = aBooking({ id: 'c', date: '2026-10-09', courtId: 'court-1' });
  const nextWeek = aBooking({ id: 'd', date: '2026-10-15', courtId: 'court-1' });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    week = signal(aWeek());
    TestBed.configureTestingModule({
      providers: [
        BookingCalendarState,
        { provide: BookingRepository, useValue: new FakeBookingRepository() },
        {
          provide: INITIAL_COURTS,
          useValue: [aCourt(), aCourt({ id: 'court-2', name: 'Cancha 2', colorIndex: 2 })],
        },
        {
          provide: INITIAL_BOOKINGS,
          useValue: [thursdayCourtOne, thursdayCourtTwo, fridayCourtOne, nextWeek],
        },
        { provide: OpeningHours, useValue: { week } },
      ],
    });
    state = TestBed.inject(BookingCalendarState);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts in week mode on today with every court visible', () => {
    expect(state.mode()).toBe('week');
    expect(state.selectedDate()).toBe('2026-10-08');
    expect(state.visibleCourtIds()).toEqual(['court-1', 'court-2']);
    expect(state.allCourtsVisible()).toBe(true);
  });

  it('shows the whole week of the selected date in week mode', () => {
    expect(state.dates()).toHaveLength(7);
    expect(state.dates()[0]).toBe('2026-10-05');
    expect(state.dates()[6]).toBe('2026-10-11');
  });

  it('shows only the selected day in day mode', () => {
    state.setMode('day');

    expect(state.dates()).toEqual(['2026-10-08']);
  });

  it('selects the whole week when a date is picked in week mode', () => {
    state.selectDate('2026-10-14');

    expect(state.dates()[0]).toBe('2026-10-12');
  });

  it('keeps the selected date when the mode changes', () => {
    state.selectDate('2026-10-14');

    state.setMode('day');

    expect(state.dates()).toEqual(['2026-10-14']);
  });

  it('moves by a week or by a day depending on the mode', () => {
    state.shift('next');
    expect(state.selectedDate()).toBe('2026-10-15');

    state.setMode('day');
    state.shift('previous');
    expect(state.selectedDate()).toBe('2026-10-14');
  });

  it('goes back to today', () => {
    state.selectDate('2027-01-01');

    state.goToToday();

    expect(state.selectedDate()).toBe('2026-10-08');
  });

  it('shows the bookings of the visible dates and courts', () => {
    expect(state.visibleBookings().map((booking) => booking.id)).toEqual(['a', 'b', 'c']);

    state.setMode('day');
    expect(state.visibleBookings().map((booking) => booking.id)).toEqual(['a', 'b']);
  });

  it('hides a court when it is toggled off and shows it again when toggled on', () => {
    state.toggleCourt('court-2');
    expect(state.visibleBookings().map((booking) => booking.id)).toEqual(['a', 'c']);
    expect(state.allCourtsVisible()).toBe(false);

    state.toggleCourt('court-2');
    expect(state.visibleCourtIds()).toEqual(['court-1', 'court-2']);
  });

  it('shows only one court', () => {
    state.showOnlyCourt('court-2');

    expect(state.visibleCourts().map((court) => court.id)).toEqual(['court-2']);
    expect(state.visibleBookings().map((booking) => booking.id)).toEqual(['b']);
  });

  it('shows every court again', () => {
    state.showOnlyCourt('court-2');

    state.showAllCourts();

    expect(state.allCourtsVisible()).toBe(true);
  });

  it('hides every court', () => {
    state.hideAllCourts();

    expect(state.visibleCourts()).toEqual([]);
    expect(state.visibleBookings()).toEqual([]);
  });

  it('lists the dates that have bookings for the visible courts', () => {
    expect(state.bookingDates()).toEqual(['2026-10-08', '2026-10-09', '2026-10-15']);

    state.showOnlyCourt('court-2');
    expect(state.bookingDates()).toEqual(['2026-10-08']);
  });

  it('follows the opening hours of the availability schedule', () => {
    expect(state.hourRange()).toEqual({ startHour: 8, endHour: 22 });

    week.set(aWeek({ monday: { opensAt: '06:00', closesAt: '23:00' } }));

    expect(state.hourRange()).toEqual({ startHour: 6, endHour: 23 });
  });

  it('opens and closes the detail of a booking', () => {
    state.openBooking(thursdayCourtOne);
    expect(state.openedBooking()).toBe(thursdayCourtOne);

    state.closeBooking();
    expect(state.openedBooking()).toBeNull();
  });

  it('keeps the opened booking in sync with the refreshed calendar', async () => {
    const refreshed = { ...thursdayCourtOne, status: 'completed' } as const;
    const repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    vi.spyOn(repository, 'list').mockResolvedValue([refreshed]);
    state.openBooking(thursdayCourtOne);

    await state.refresh();

    expect(state.openedBooking()).toEqual(refreshed);
  });

  it('keeps the opened booking when the refreshed calendar no longer lists it', async () => {
    const repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    vi.spyOn(repository, 'list').mockResolvedValue([]);
    state.openBooking(thursdayCourtOne);

    await state.refresh();

    expect(state.openedBooking()).toBe(thursdayCourtOne);
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the first load resolves', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('is not loading when moving to a date outside the loaded window', async () => {
    await state.load();

    state.selectDate('2026-12-01');

    expect(state.isLoading()).toBe(false);
  });
});
