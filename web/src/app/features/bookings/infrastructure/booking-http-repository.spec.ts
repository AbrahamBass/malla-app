import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BookingHttpRepository } from './booking-http-repository';

describe('BookingHttpRepository', () => {
  let repository: BookingHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BookingHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(BookingHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('maps hours and statuses to the calendar model', async () => {
    const bookings = repository.list({ from: '2026-10-05', to: '2026-10-11' });

    server
      .expectOne((request) => request.url === '/api/bookings')
      .flush([
        {
          id: '1',
          courtId: 'c',
          date: '2026-10-08',
          startHour: 9,
          endHour: 11,
          status: 'noShow',
          totalPrice: 100,
          customerName: 'Ana',
        },
      ]);

    expect((await bookings)[0]).toMatchObject({ from: '09:00', to: '11:00', status: 'no_show' });
  });

  it('records a customer who did not come', () => {
    repository.changeStatus('1', 'no_show');

    expect(server.expectOne('/api/bookings/1/status').request.body).toEqual({ status: 'noShow' });
  });

  it('creates a booking with an idempotency key', () => {
    repository.create({
      courtId: 'c',
      date: '2026-10-08',
      startHour: 9,
      endHour: 10,
      customerName: 'Ana',
      customerPhone: '3001234567',
      payment: { method: 'card_terminal', amount: 100 },
    });

    const { request } = server.expectOne('/api/bookings');

    expect(request.headers.has('Idempotency-Key')).toBe(true);
    expect(request.body.payment.method).toBe('cardTerminal');
  });
});
