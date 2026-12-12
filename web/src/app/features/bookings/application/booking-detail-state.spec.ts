import { TestBed } from '@angular/core/testing';
import { BookingRepository } from '../domain/booking-repository';
import { aBooking, aBookingDetail, aPayment } from '../testing/builders';
import { FakeBookingRepository } from '../testing/fake-booking-repository';
import { provideBookingsTesting } from '../testing/provide-bookings-testing';
import { BookingCalendarState } from './booking-calendar-state';
import { BookingDetailState, CHARGE_POLL_INTERVAL_MS } from './booking-detail-state';

describe('BookingDetailState', () => {
  let state: BookingDetailState;
  let calendar: BookingCalendarState;
  let repository: FakeBookingRepository;

  const booking = aBooking({ id: 'a' });

  async function settle(): Promise<void> {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.tick();
  }

  async function open(id = 'a'): Promise<void> {
    calendar.openBooking(aBooking({ id }));
    await settle();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideBookingsTesting({ bookings: [booking] })],
    });
    repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    calendar = TestBed.inject(BookingCalendarState);
    state = TestBed.inject(BookingDetailState);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has no detail until a booking is opened', async () => {
    await settle();

    expect(state.detail()).toBeNull();
    expect(state.isLoading()).toBe(false);
  });

  it('loads the detail of the opened booking', async () => {
    repository.setDetail(aBookingDetail({ id: 'a', customerPhone: '3001112233' }));

    calendar.openBooking(booking);
    TestBed.tick();

    expect(state.isLoading()).toBe(true);
    await settle();
    expect(state.isLoading()).toBe(false);
    expect(state.detail()?.customerPhone).toBe('3001112233');
  });

  it('clears the detail when the booking is closed', async () => {
    await open();

    calendar.closeBooking();
    await settle();

    expect(state.detail()).toBeNull();
    expect(state.isLoading()).toBe(false);
  });

  it('reports a failed load and loads again on retry', async () => {
    repository.detailRejection = 'UNKNOWN';
    await open();
    expect(state.failure()).toBe('UNKNOWN');
    expect(state.detail()).toBeNull();

    repository.detailRejection = null;
    await state.retry();

    expect(state.failure()).toBeNull();
    expect(state.detail()?.id).toBe('a');
  });

  it('ignores the detail of a booking that is no longer open', async () => {
    const slowDetail = repository.detail.bind(repository);
    repository.detail = async (id) => {
      const detail = await slowDetail(id);
      await new Promise((resolve) => setTimeout(resolve, id === 'a' ? 1000 : 10));
      return detail;
    };

    calendar.openBooking(aBooking({ id: 'a' }));
    TestBed.tick();
    calendar.openBooking(aBooking({ id: 'b' }));
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(2000);

    expect(state.detail()?.id).toBe('b');
  });

  describe('adding a payment', () => {
    beforeEach(() => {
      repository.setDetail(aBookingDetail({ id: 'a', total: 80000, pendingAmount: 80000 }));
    });

    it('records the payment and refreshes the detail', async () => {
      await open();

      await state.addPayment({ method: 'cash', amount: 30000 });

      expect(repository.paymentsAdded).toEqual([
        { id: 'a', payment: { method: 'cash', amount: 30000 } },
      ]);
      expect(state.detail()?.paidAmount).toBe(30000);
      expect(state.detail()?.pendingAmount).toBe(50000);
      expect(state.detail()?.payments).toHaveLength(1);
    });

    it('refreshes the calendar afterwards', async () => {
      await open();
      const refresh = vi.spyOn(calendar, 'refresh');

      await state.addPayment({ method: 'cash', amount: 30000 });

      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('is saving while the request is in flight', async () => {
      await open();

      const saving = state.addPayment({ method: 'cash', amount: 1000 });

      expect(state.isSaving()).toBe(true);
      await saving;
      expect(state.isSaving()).toBe(false);
    });

    it('keeps the QR of a transfer so it can be shown right away', async () => {
      await open();

      await state.addPayment({ method: 'transfer', amount: 40000 });

      expect(state.newCharge()).toMatchObject({ method: 'transfer', status: 'pending' });
      expect(state.newCharge()?.qr).toContain('data:image/png');
    });

    it('does not keep a QR for cash', async () => {
      await open();

      await state.addPayment({ method: 'cash', amount: 40000 });

      expect(state.newCharge()).toBeNull();
    });

    it('hides the QR when it is dismissed', async () => {
      await open();
      await state.addPayment({ method: 'transfer', amount: 40000 });

      state.dismissCharge();

      expect(state.newCharge()).toBeNull();
    });

    it('explains why the payment was rejected and stops saving', async () => {
      await open();
      repository.rejection = 'PAYMENT_TOO_HIGH';

      await state.addPayment({ method: 'cash', amount: 999999 });

      expect(state.failure()).toBe('PAYMENT_TOO_HIGH');
      expect(state.isSaving()).toBe(false);
      expect(state.detail()?.payments).toEqual([]);
    });

    it('clears an earlier failure on the next attempt', async () => {
      await open();
      repository.rejection = 'PAYMENT_TOO_HIGH';
      await state.addPayment({ method: 'cash', amount: 999999 });
      repository.rejection = null;

      await state.addPayment({ method: 'cash', amount: 1000 });

      expect(state.failure()).toBeNull();
    });

    it('ignores a payment when no booking is open', async () => {
      await state.addPayment({ method: 'cash', amount: 1000 });

      expect(repository.paymentsAdded).toEqual([]);
    });
  });

  describe('changing the status', () => {
    it('records the change, closes the detail and refreshes the calendar', async () => {
      await open();
      const refresh = vi.spyOn(calendar, 'refresh');

      await state.changeStatus('cancelled');

      expect(repository.changes).toEqual([{ id: 'a', status: 'cancelled' }]);
      expect(calendar.openedBooking()).toBeNull();
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('keeps the detail open and explains why the booking cannot be finished', async () => {
      await open();
      repository.rejection = 'BOOKING_NOT_PAID';

      await state.changeStatus('completed');

      expect(calendar.openedBooking()?.id).toBe('a');
      expect(state.failure()).toBe('BOOKING_NOT_PAID');
    });
  });

  describe('waiting for a transfer', () => {
    const pendingTransfer = aPayment({ method: 'transfer', status: 'pending', qr: 'data:x' });

    it('checks the booking again while a payment is pending', async () => {
      repository.setDetail(aBookingDetail({ id: 'a', payments: [pendingTransfer] }));
      await open();
      const loads = repository.detailsRequested;

      await vi.advanceTimersByTimeAsync(CHARGE_POLL_INTERVAL_MS);

      expect(repository.detailsRequested).toBe(loads + 1);
    });

    it('stops checking once nothing is pending', async () => {
      repository.setDetail(aBookingDetail({ id: 'a', payments: [pendingTransfer] }));
      await open();
      repository.setDetail(
        aBookingDetail({ id: 'a', payments: [{ ...pendingTransfer, status: 'paid' }] }),
      );
      await vi.advanceTimersByTimeAsync(CHARGE_POLL_INTERVAL_MS);
      TestBed.tick();
      const loads = repository.detailsRequested;

      await vi.advanceTimersByTimeAsync(CHARGE_POLL_INTERVAL_MS * 3);

      expect(repository.detailsRequested).toBe(loads);
      expect(state.detail()?.payments[0].status).toBe('paid');
    });

    it('does not check when there is nothing pending', async () => {
      await open();
      const loads = repository.detailsRequested;

      await vi.advanceTimersByTimeAsync(CHARGE_POLL_INTERVAL_MS * 3);

      expect(repository.detailsRequested).toBe(loads);
    });
  });
});
