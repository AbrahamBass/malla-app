import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BusinessDetailDto, BusinessDto } from './platform-dto';
import { PlatformHttpRepository } from './platform-http-repository';

describe('PlatformHttpRepository', () => {
  const businessDto: BusinessDto = {
    id: 'b1',
    name: 'Canchas El Golazo',
    ownerUsername: 'golazo',
    createdAt: '2026-01-02T12:00:00Z',
    status: 'Active',
    access: 'Grace',
    blockReason: null,
    validUntil: '2026-01-17T12:00:00Z',
    blockedAt: '2026-01-22T12:00:00Z',
    daysLeft: 3,
    monthlyPrice: 129900,
    hasPaid: true,
    listing: 'Published',
  };
  const detailDto: BusinessDetailDto = {
    business: businessDto,
    events: [
      {
        type: 'duplicate_payment',
        detail: 'x2',
        actor: 'sistema',
        occurredAt: '2026-01-05T12:00:00Z',
      },
    ],
    invoices: [
      {
        id: 'inv-1',
        sequence: 1,
        amount: 129900,
        status: 'Paid',
        periodStart: null,
        periodEnd: null,
        paidAt: '2026-01-05T12:00:00Z',
        method: 'manual',
        createdAt: '2026-01-04T12:00:00Z',
      },
    ],
  };
  let repository: PlatformHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PlatformHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(PlatformHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  describe('list', () => {
    it('reads the businesses and maps their state', async () => {
      const result = repository.list();

      const pending = server.expectOne('/api/platform/businesses');
      pending.flush([businessDto]);

      expect(pending.request.method).toBe('GET');
      expect((await result)[0]).toMatchObject({
        id: 'b1',
        status: 'active',
        access: 'grace',
        blockReason: null,
        hasPaid: true,
      });
    });

    it.each([
      ['Active', 'active'],
      ['Suspended', 'suspended'],
      ['Canceled', 'canceled'],
    ] as const)('maps the %s status to %s', async (status, expected) => {
      const result = repository.list();

      server.expectOne('/api/platform/businesses').flush([{ ...businessDto, status }]);

      expect((await result)[0].status).toBe(expected);
    });

    it.each([
      ['Trial', 'trial'],
      ['Paid', 'paid'],
      ['Grace', 'grace'],
      ['Blocked', 'blocked'],
    ] as const)('maps the %s access to %s', async (access, expected) => {
      const result = repository.list();

      server.expectOne('/api/platform/businesses').flush([{ ...businessDto, access }]);

      expect((await result)[0].access).toBe(expected);
    });

    it.each([
      ['Unpaid', 'unpaid'],
      ['Suspended', 'suspended'],
      ['Canceled', 'canceled'],
    ] as const)('maps the %s block reason to %s', async (blockReason, expected) => {
      const result = repository.list();

      server.expectOne('/api/platform/businesses').flush([{ ...businessDto, blockReason }]);

      expect((await result)[0].blockReason).toBe(expected);
    });

    it('reports the code of a rejected request', async () => {
      const result = repository.list();

      server
        .expectOne('/api/platform/businesses')
        .flush({ code: 'PLATFORM_ONLY' }, { status: 403, statusText: 'Forbidden' });

      await expect(result).rejects.toMatchObject({ code: 'PLATFORM_ONLY' });
    });
  });

  describe('detail', () => {
    it('reads the business with its events and invoices', async () => {
      const result = repository.detail('b1');

      const pending = server.expectOne('/api/platform/businesses/b1');
      pending.flush(detailDto);

      const detail = await result;
      expect(pending.request.method).toBe('GET');
      expect(detail.business.access).toBe('grace');
      expect(detail.events[0].type).toBe('duplicate_payment');
      expect(detail.invoices[0]).toMatchObject({ status: 'paid', method: 'manual' });
    });

    it.each([
      ['Pending', 'pending'],
      ['Paid', 'paid'],
      ['Void', 'void'],
    ] as const)('maps the %s invoice status to %s', async (status, expected) => {
      const result = repository.detail('b1');

      server.expectOne('/api/platform/businesses/b1').flush({
        ...detailDto,
        invoices: [{ ...detailDto.invoices[0], status }],
      });

      expect((await result).invoices[0].status).toBe(expected);
    });

    it('reports a business that does not exist', async () => {
      const result = repository.detail('nope');

      server
        .expectOne('/api/platform/businesses/nope')
        .flush({ code: 'NOT_FOUND' }, { status: 404, statusText: 'Not Found' });

      await expect(result).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('create', () => {
    const newBusiness = { businessName: 'Nuevo', fullName: 'Ana Gómez', username: 'nuevo' };
    const credentials = {
      businessId: 'b9',
      username: 'nuevo',
      temporaryPassword: 'Temp-1234',
      agentToken: 'token',
      trialEndsAt: '2026-01-30T12:00:00Z',
    };

    it('posts the business and returns the credentials', async () => {
      const result = repository.create(newBusiness);

      const pending = server.expectOne('/api/platform/businesses');
      pending.flush(credentials, { status: 201, statusText: 'Created' });

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toEqual(newBusiness);
      expect(await result).toEqual(credentials);
    });

    it('reports a username that is already taken', async () => {
      const result = repository.create(newBusiness);

      server
        .expectOne('/api/platform/businesses')
        .flush({ code: 'USERNAME_TAKEN' }, { status: 409, statusText: 'Conflict' });

      await expect(result).rejects.toMatchObject({ code: 'USERNAME_TAKEN' });
    });
  });

  describe('extendTrial', () => {
    it('posts the days and returns the updated detail', async () => {
      const result = repository.extendTrial('b1', 15);

      const pending = server.expectOne('/api/platform/businesses/b1/extend-trial');
      pending.flush(detailDto);

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toEqual({ days: 15 });
      expect((await result).business.id).toBe('b1');
    });

    it('reports a trial that is already over', async () => {
      const result = repository.extendTrial('b1', 15);

      server
        .expectOne('/api/platform/businesses/b1/extend-trial')
        .flush({ code: 'TRIAL_OVER' }, { status: 409, statusText: 'Conflict' });

      await expect(result).rejects.toMatchObject({ code: 'TRIAL_OVER' });
    });
  });

  describe('suspend and reactivate', () => {
    it('suspends without a body', async () => {
      const result = repository.suspend('b1');

      const pending = server.expectOne('/api/platform/businesses/b1/suspend');
      pending.flush(detailDto);

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toBeNull();
      await result;
    });

    it('reactivates without a body', async () => {
      const result = repository.reactivate('b1');

      const pending = server.expectOne('/api/platform/businesses/b1/reactivate');
      pending.flush(detailDto);

      expect(pending.request.body).toBeNull();
      await result;
    });

    it.each([
      ['suspend', 'NOT_ACTIVE'],
      ['reactivate', 'NOT_SUSPENDED'],
    ] as const)('reports the code when %s is refused', async (action, code) => {
      const result = repository[action]('b1');

      server
        .expectOne(`/api/platform/businesses/b1/${action}`)
        .flush({ code }, { status: 409, statusText: 'Conflict' });

      await expect(result).rejects.toMatchObject({ code });
    });
  });

  describe('listing', () => {
    it.each([
      ['NotPublished', 'not_published'],
      ['Published', 'published'],
      ['Hidden', 'hidden'],
    ] as const)('maps the %s listing to %s', async (listing, expected) => {
      const result = repository.list();

      server.expectOne('/api/platform/businesses').flush([{ ...businessDto, listing }]);

      expect((await result)[0].listing).toBe(expected);
    });

    it('defaults to not published when the API omits the listing', async () => {
      const { listing: _omitted, ...withoutListing } = businessDto;
      const result = repository.list();

      server.expectOne('/api/platform/businesses').flush([withoutListing]);

      expect((await result)[0].listing).toBe('not_published');
    });

    it('hides the listing without a body and maps the detail', async () => {
      const result = repository.hideListing('b1');

      const pending = server.expectOne('/api/platform/businesses/b1/hide-listing');
      pending.flush({ ...detailDto, business: { ...businessDto, listing: 'Hidden' } });

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toBeNull();
      expect((await result).business.listing).toBe('hidden');
    });

    it('shows the listing without a body and maps the detail', async () => {
      const result = repository.showListing('b1');

      const pending = server.expectOne('/api/platform/businesses/b1/show-listing');
      pending.flush(detailDto);

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toBeNull();
      expect((await result).business.listing).toBe('published');
    });

    it.each([
      ['hideListing', 'hide-listing'],
      ['showListing', 'show-listing'],
    ] as const)('reports the code when %s fails', async (action, path) => {
      const result = repository[action]('b1');

      server
        .expectOne(`/api/platform/businesses/b1/${path}`)
        .flush({ code: 'PLATFORM_ONLY' }, { status: 403, statusText: 'Forbidden' });

      await expect(result).rejects.toMatchObject({ code: 'PLATFORM_ONLY' });
    });
  });

  describe('registerPayment', () => {
    const payment = { amount: 129900, note: 'Transferencia' };

    it('posts the payment with an idempotency key', async () => {
      const result = repository.registerPayment('b1', payment);

      const pending = server.expectOne('/api/platform/businesses/b1/payments');
      pending.flush(detailDto);

      expect(pending.request.method).toBe('POST');
      expect(pending.request.body).toEqual(payment);
      expect(pending.request.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
      await result;
    });

    it('sends the default amount and note as null', async () => {
      const result = repository.registerPayment('b1', { amount: null, note: null });

      const pending = server.expectOne('/api/platform/businesses/b1/payments');
      pending.flush(detailDto);

      expect(pending.request.body).toEqual({ amount: null, note: null });
      await result;
    });

    it('reuses the key when the same payment is retried after a failure', async () => {
      const first = repository.registerPayment('b1', payment);
      const firstRequest = server.expectOne('/api/platform/businesses/b1/payments');
      firstRequest.flush({ code: 'PAYMENT_PROVIDER_ERROR' }, { status: 502, statusText: 'Bad' });
      await expect(first).rejects.toMatchObject({ code: 'PAYMENT_PROVIDER_ERROR' });

      const second = repository.registerPayment('b1', payment);
      const secondRequest = server.expectOne('/api/platform/businesses/b1/payments');
      secondRequest.flush(detailDto);
      await second;

      expect(secondRequest.request.headers.get('Idempotency-Key')).toBe(
        firstRequest.request.headers.get('Idempotency-Key'),
      );
    });

    it('uses a new key once a payment succeeded', async () => {
      const first = repository.registerPayment('b1', payment);
      const firstRequest = server.expectOne('/api/platform/businesses/b1/payments');
      firstRequest.flush(detailDto);
      await first;

      const second = repository.registerPayment('b1', payment);
      const secondRequest = server.expectOne('/api/platform/businesses/b1/payments');
      secondRequest.flush(detailDto);
      await second;

      expect(secondRequest.request.headers.get('Idempotency-Key')).not.toBe(
        firstRequest.request.headers.get('Idempotency-Key'),
      );
    });

    it('uses different keys for different businesses', async () => {
      const first = repository.registerPayment('b1', payment);
      const second = repository.registerPayment('b2', payment);

      const firstRequest = server.expectOne('/api/platform/businesses/b1/payments');
      const secondRequest = server.expectOne('/api/platform/businesses/b2/payments');
      firstRequest.flush(detailDto);
      secondRequest.flush(detailDto);
      await Promise.all([first, second]);

      expect(secondRequest.request.headers.get('Idempotency-Key')).not.toBe(
        firstRequest.request.headers.get('Idempotency-Key'),
      );
    });

    it.each([['SUBSCRIPTION_NOT_RENEWABLE'], ['SUBSCRIPTION_CANCELED']])(
      'reports the code %s',
      async (code) => {
        const result = repository.registerPayment('b1', payment);

        server
          .expectOne('/api/platform/businesses/b1/payments')
          .flush({ code }, { status: 409, statusText: 'Conflict' });

        await expect(result).rejects.toMatchObject({ code });
      },
    );
  });
});
