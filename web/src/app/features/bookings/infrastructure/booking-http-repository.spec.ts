import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BookingPaymentDto } from './booking-dto';
import { BookingHttpRepository } from './booking-http-repository';

function paymentDto(changes: Partial<BookingPaymentDto> = {}): BookingPaymentDto {
  return {
    id: 'p1',
    method: 'transfer',
    amount: 5000,
    status: 'pending',
    createdAt: '2026-10-08T15:00:00Z',
    paidAt: null,
    qr: null,
    brebKey: null,
    ...changes,
  };
}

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

  it('marks a class hold with isClass', async () => {
    const bookings = repository.list({ from: '2026-10-05', to: '2026-10-11' });

    server
      .expectOne((request) => request.url === '/api/bookings')
      .flush([
        {
          id: '1',
          courtId: 'c',
          date: '2026-10-08',
          startHour: 9,
          endHour: 10,
          status: 'confirmed',
          totalPrice: 100,
          customerName: 'Clase',
          isClass: true,
        },
      ]);

    expect((await bookings)[0].isClass).toBe(true);
  });

  it('treats a booking without isClass as a regular booking', async () => {
    const bookings = repository.list({ from: '2026-10-05', to: '2026-10-11' });

    server
      .expectOne((request) => request.url === '/api/bookings')
      .flush([
        {
          id: '1',
          courtId: 'c',
          date: '2026-10-08',
          startHour: 9,
          endHour: 10,
          status: 'confirmed',
          totalPrice: 100,
          customerName: 'Ana',
        },
      ]);

    expect((await bookings)[0].isClass).toBe(false);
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

  it('searches customers with the search text and the page', async () => {
    const page = repository.searchCustomers({ search: 'ana', page: 1, pageSize: 8 });

    const request = server.expectOne((candidate) => candidate.url === '/api/customers');
    request.flush({ items: [{ id: '1', fullName: 'Ana Torres', phone: '300' }], total: 12 });

    expect(request.request.params.get('search')).toBe('ana');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('pageSize')).toBe('8');
    expect(await page).toEqual({
      items: [{ id: '1', fullName: 'Ana Torres', phone: '300' }],
      total: 12,
    });
  });

  it('maps the detail of a booking with its payments', async () => {
    const detail = repository.detail('b1');

    server.expectOne('/api/bookings/b1').flush({
      id: 'b1',
      courtId: 'c',
      date: '2026-10-08',
      startHour: 18,
      endHour: 20,
      status: 'noShow',
      totalPrice: 100000,
      paidAmount: 30000,
      pendingAmount: 70000,
      customerName: 'Ana',
      customerPhone: '3001234567',
      payments: [paymentDto({ method: 'cardTerminal', status: 'needsReview' })],
    });

    expect(await detail).toMatchObject({
      from: '18:00',
      to: '20:00',
      status: 'no_show',
      total: 100000,
      paidAmount: 30000,
      pendingAmount: 70000,
      customerPhone: '3001234567',
      payments: [{ id: 'p1', method: 'card_terminal', status: 'needs_review', qr: null }],
    });
  });

  it('adds a payment with an idempotency key and maps the method', async () => {
    const created = repository.addPayment('b1', { method: 'card_terminal', amount: 50000 });

    const call = server.expectOne('/api/bookings/b1/payments');
    call.flush(paymentDto({ method: 'cardTerminal', status: 'paid', amount: 50000 }));

    expect(call.request.headers.has('Idempotency-Key')).toBe(true);
    expect(call.request.body).toEqual({ method: 'cardTerminal', amount: 50000 });
    expect((await created).method).toBe('card_terminal');
  });

  it('keeps a ready-made image source for the QR of a transfer', async () => {
    const created = repository.addPayment('b1', { method: 'transfer', amount: 5000 });

    server
      .expectOne('/api/bookings/b1/payments')
      .flush(paymentDto({ qr: 'data:image/png;base64,AAAA', brebKey: '@llave' }));

    expect(await created).toMatchObject({ qr: 'data:image/png;base64,AAAA', brebKey: '@llave' });
  });

  it('turns a raw base64 QR into a PNG image source', async () => {
    const created = repository.addPayment('b1', { method: 'transfer', amount: 5000 });

    server.expectOne('/api/bookings/b1/payments').flush(paymentDto({ qr: 'AAAA' }));

    expect((await created).qr).toBe('data:image/png;base64,AAAA');
  });

  it('rejects a payment with the code reported by the API', async () => {
    const created = repository.addPayment('b1', { method: 'cash', amount: 999999 });

    server
      .expectOne('/api/bookings/b1/payments')
      .flush({ code: 'PAYMENT_TOO_HIGH' }, { status: 400, statusText: 'Bad Request' });

    await expect(created).rejects.toMatchObject({ code: 'PAYMENT_TOO_HIGH' });
  });
});
