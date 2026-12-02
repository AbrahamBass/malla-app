import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FULL_DAY } from '../domain/rate-span';
import { DynamicRatesHttpRepository } from './dynamic-rates-http-repository';

describe('DynamicRatesHttpRepository', () => {
  let repository: DynamicRatesHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [DynamicRatesHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(DynamicRatesHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('maps a rate without hours to the whole day', async () => {
    const rates = repository.list();

    server
      .expectOne('/api/rates')
      .flush([{ weekday: 'monday', date: null, from: null, to: null, pricePerHour: 1000 }]);

    expect((await rates)[0].span).toEqual(FULL_DAY);
  });

  it('sends several weekdays with an idempotency key', () => {
    repository.add({
      targets: [
        { kind: 'weekday', weekday: 'monday' },
        { kind: 'weekday', weekday: 'friday' },
      ],
      span: FULL_DAY,
      pricePerHour: 1000,
    });

    const { request } = server.expectOne('/api/rates');

    expect(request.body).toEqual({ weekdays: ['monday', 'friday'], pricePerHour: 1000 });
    expect(request.headers.has('Idempotency-Key')).toBe(true);
  });
});
