import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AvailabilityHttpRepository } from './availability-http-repository';

describe('AvailabilityHttpRepository', () => {
  const response = { maxDaysAhead: 10, week: [], exceptions: [] };
  let repository: AvailabilityHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AvailabilityHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(AvailabilityHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('tells full day blocks apart from time ranges', async () => {
    const availability = repository.load();

    server.expectOne('/api/availability').flush({
      ...response,
      exceptions: [
        { date: '2999-01-01', from: null, to: null },
        { date: '2999-01-02', from: '14:00', to: '16:00' },
      ],
    });

    expect((await availability).exceptions.map((exception) => exception.kind)).toEqual([
      'full_day',
      'time_range',
    ]);
  });

  it('identifies the block to remove by date and range', () => {
    repository.unblock({ kind: 'time_range', date: '2999-01-02', from: '14:00', to: '16:00' });

    const { request } = server.expectOne((candidate) => candidate.method === 'DELETE');

    expect(request.params.toString()).toBe('date=2999-01-02&from=14:00&to=16:00');
  });
});
