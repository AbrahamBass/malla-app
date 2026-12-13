import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SubscriptionDto } from './subscription-dto';
import { SubscriptionHttpRepository } from './subscription-http-repository';

describe('SubscriptionHttpRepository', () => {
  const dto: SubscriptionDto = {
    access: 'Grace',
    status: 'Active',
    blockReason: null,
    validUntil: '2026-01-16T12:00:00Z',
    blockedAt: '2026-01-21T12:00:00Z',
    daysLeft: 3,
    monthlyPrice: 129900,
    hasPaid: true,
    canPay: true,
    nextPeriodStart: '2026-01-16T12:00:00Z',
    nextPeriodEnd: '2026-02-16T12:00:00Z',
  };
  let repository: SubscriptionHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SubscriptionHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(SubscriptionHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  describe('status', () => {
    it('reads the subscription of the business', async () => {
      const result = repository.status();

      const pending = server.expectOne('/api/subscription');
      pending.flush(dto);

      expect(pending.request.method).toBe('GET');
      expect(await result).toEqual({
        access: 'grace',
        status: 'active',
        blockReason: null,
        validUntil: '2026-01-16T12:00:00Z',
        blockedAt: '2026-01-21T12:00:00Z',
        daysLeft: 3,
        monthlyPrice: 129900,
        hasPaid: true,
        canPay: true,
        nextPeriodStart: '2026-01-16T12:00:00Z',
        nextPeriodEnd: '2026-02-16T12:00:00Z',
      });
    });

    it.each([
      ['Trial', 'trial'],
      ['Paid', 'paid'],
      ['Grace', 'grace'],
      ['Blocked', 'blocked'],
    ] as const)('maps the %s access to %s', async (access, expected) => {
      const result = repository.status();

      server.expectOne('/api/subscription').flush({ ...dto, access });

      expect((await result).access).toBe(expected);
    });

    it.each([
      ['Active', 'active'],
      ['Suspended', 'suspended'],
      ['Canceled', 'canceled'],
    ] as const)('maps the %s status to %s', async (status, expected) => {
      const result = repository.status();

      server.expectOne('/api/subscription').flush({ ...dto, status });

      expect((await result).status).toBe(expected);
    });

    it.each([
      ['Unpaid', 'unpaid'],
      ['Suspended', 'suspended'],
      ['Canceled', 'canceled'],
    ] as const)('maps the %s block reason to %s', async (blockReason, expected) => {
      const result = repository.status();

      server.expectOne('/api/subscription').flush({ ...dto, access: 'Blocked', blockReason });

      expect((await result).blockReason).toBe(expected);
    });

    it('reports the code of a rejected request', async () => {
      const result = repository.status();

      server
        .expectOne('/api/subscription')
        .flush({ code: 'SUBSCRIPTION_BLOCKED' }, { status: 402, statusText: 'Payment Required' });

      await expect(result).rejects.toMatchObject({ code: 'SUBSCRIPTION_BLOCKED' });
    });
  });

  describe('charge', () => {
    const chargeDto = {
      invoiceId: 'inv-1',
      amount: 129900,
      qr: 'data:image/png;base64,QR',
      brebKey: '@malla',
      expiresAt: '2026-01-10T20:45:00Z',
      periodStart: '2026-01-16T12:00:00Z',
      periodEnd: '2026-02-16T12:00:00Z',
    };

    it('requests the charge without a body', async () => {
      const result = repository.charge();

      const pending = server.expectOne('/api/subscription/charge');
      pending.flush(chargeDto);

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toBeNull();
      expect(await result).toEqual(chargeDto);
    });

    it('keeps a charge without a QR image', async () => {
      const result = repository.charge();

      server.expectOne('/api/subscription/charge').flush({ ...chargeDto, qr: null });

      expect((await result).qr).toBeNull();
    });

    it.each([
      [409, 'SUBSCRIPTION_NOT_RENEWABLE'],
      [409, 'SUBSCRIPTION_SUSPENDED'],
      [409, 'SUBSCRIPTION_CANCELED'],
      [409, 'AMOUNT_NOT_CHARGEABLE'],
      [502, 'PAYMENT_PROVIDER_ERROR'],
      [503, 'PLATFORM_PAYMENTS_NOT_CONFIGURED'],
    ])('reports %i %s', async (status, code) => {
      const result = repository.charge();

      server.expectOne('/api/subscription/charge').flush({ code }, { status, statusText: 'Error' });

      await expect(result).rejects.toMatchObject({ code });
    });

    it('reports an unknown code when the answer has none', async () => {
      const result = repository.charge();

      server
        .expectOne('/api/subscription/charge')
        .flush(null, { status: 500, statusText: 'Error' });

      await expect(result).rejects.toMatchObject({ code: 'UNKNOWN' });
    });
  });

  describe('verify', () => {
    it('asks the API to check the live QR and maps the new status', async () => {
      const result = repository.verify();

      const pending = server.expectOne('/api/subscription/verify');
      pending.flush({ ...dto, access: 'Paid' });

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toBeNull();
      expect((await result).access).toBe('paid');
    });

    it('reports the code of a rejected verification', async () => {
      const result = repository.verify();

      server
        .expectOne('/api/subscription/verify')
        .flush({ code: 'PAYMENT_PROVIDER_ERROR' }, { status: 502, statusText: 'Bad Gateway' });

      await expect(result).rejects.toMatchObject({ code: 'PAYMENT_PROVIDER_ERROR' });
    });
  });

  describe('invoices', () => {
    const invoiceDto = {
      id: 'inv-1',
      sequence: 4,
      amount: 129900,
      status: 'Paid',
      periodStart: '2026-01-16T12:00:00Z',
      periodEnd: '2026-02-16T12:00:00Z',
      paidAt: '2026-01-15T12:00:00Z',
      method: 'manual',
      createdAt: '2026-01-14T12:00:00Z',
    };

    it('lists the invoices keeping the order of the API', async () => {
      const result = repository.invoices();

      const pending = server.expectOne('/api/subscription/invoices');
      pending.flush([
        { ...invoiceDto, id: 'inv-2', sequence: 5 },
        { ...invoiceDto, id: 'inv-1' },
      ]);

      expect(pending.request.method).toBe('GET');
      expect((await result).map((invoice) => invoice.id)).toEqual(['inv-2', 'inv-1']);
    });

    it.each([
      ['Pending', 'pending'],
      ['Paid', 'paid'],
      ['Void', 'void'],
    ])('maps the %s invoice status to %s', async (status, expected) => {
      const result = repository.invoices();

      server.expectOne('/api/subscription/invoices').flush([{ ...invoiceDto, status }]);

      expect((await result)[0].status).toBe(expected);
    });

    it('keeps the payment method and date', async () => {
      const result = repository.invoices();

      server.expectOne('/api/subscription/invoices').flush([invoiceDto]);

      expect((await result)[0]).toMatchObject({
        sequence: 4,
        method: 'manual',
        paidAt: '2026-01-15T12:00:00Z',
      });
    });

    it('reports the code of a rejected request', async () => {
      const result = repository.invoices();

      server
        .expectOne('/api/subscription/invoices')
        .flush({ code: 'FORBIDDEN' }, { status: 403, statusText: 'Forbidden' });

      await expect(result).rejects.toMatchObject({ code: 'FORBIDDEN' });
    });
  });
});
