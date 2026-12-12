import { TestBed } from '@angular/core/testing';
import { BookingRepository } from '../domain/booking-repository';
import { FakeBookingRepository } from '../testing/fake-booking-repository';
import {
  CustomerSearchState,
  MIN_SEARCH_LENGTH,
  SEARCH_DEBOUNCE_MS,
  SEARCH_PAGE_SIZE,
} from './customer-search-state';

describe('CustomerSearchState', () => {
  let state: CustomerSearchState;
  let repository: FakeBookingRepository;

  const names = (): string[] => state.customers().map((customer) => customer.fullName);

  beforeEach(() => {
    vi.useFakeTimers();
    repository = new FakeBookingRepository();
    TestBed.configureTestingModule({
      providers: [CustomerSearchState, { provide: BookingRepository, useValue: repository }],
    });
    state = TestBed.inject(CustomerSearchState);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts idle without results', () => {
    expect(state.phase()).toBe('idle');
    expect(state.customers()).toEqual([]);
  });

  it('sends a single request after the user stops typing', async () => {
    state.type('a');
    state.type('an');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS - 100);
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS - 1);

    expect(repository.customerQueries).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);

    expect(repository.customerQueries).toEqual([
      { search: 'ana', page: 1, pageSize: SEARCH_PAGE_SIZE },
    ]);
  });

  it('shows that it is searching while it waits for the debounce', () => {
    state.type('ana');

    expect(state.phase()).toBe('searching');
    expect(repository.customerQueries).toEqual([]);
  });

  it('shows the customers found with the total', async () => {
    state.type('torres');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(state.phase()).toBe('done');
    expect(names()).toEqual(['Ana Torres', 'Andrés Torres']);
    expect(state.total()).toBe(2);
    expect(state.hasMore()).toBe(false);
  });

  it('reports when there are more customers than the ones shown', async () => {
    repository.customers = Array.from({ length: 12 }, (_, index) => ({
      id: `c-${index}`,
      fullName: `Cliente ${index}`,
      phone: '3000000000',
    }));
    state.type('cliente');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(state.customers()).toHaveLength(SEARCH_PAGE_SIZE);
    expect(state.total()).toBe(12);
    expect(state.hasMore()).toBe(true);
  });

  it('reports an empty result', async () => {
    state.type('zzzz');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(state.isEmpty()).toBe(true);
  });

  it('does not search for fewer characters than the minimum', async () => {
    state.type('a'.repeat(MIN_SEARCH_LENGTH - 1));
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS * 2);

    expect(repository.customerQueries).toEqual([]);
    expect(state.phase()).toBe('idle');
  });

  it('ignores spaces around the text', async () => {
    state.type('  ana  ');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(repository.customerQueries[0].search).toBe('ana');
  });

  it('does not search again when only spaces change', async () => {
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    state.type('ana ');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(repository.customerQueries).toHaveLength(1);
    expect(state.phase()).toBe('done');
  });

  it('ignores the response of an older search', async () => {
    repository.searchDelay = ({ search }) => (search === 'ana' ? 1000 : 10);
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    state.type('laura');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS + 10);
    await vi.advanceTimersByTimeAsync(2000);

    expect(names()).toEqual(['Laura Gómez']);
  });

  it('drops the pending response when the text becomes too short', async () => {
    repository.searchDelay = () => 500;
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    state.type('a');
    await vi.advanceTimersByTimeAsync(2000);

    expect(state.phase()).toBe('idle');
    expect(state.customers()).toEqual([]);
  });

  it('reports a failed search and retries it', async () => {
    repository.searchRejection = 'UNKNOWN';
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    expect(state.phase()).toBe('failed');

    repository.searchRejection = null;
    state.retry();
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    expect(state.phase()).toBe('done');
    expect(state.customers().length).toBeGreaterThan(0);
  });

  it('goes back to idle when cleared', async () => {
    state.type('ana');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);

    state.clear();

    expect(state.phase()).toBe('idle');
    expect(state.term()).toBe('');
    expect(state.customers()).toEqual([]);
  });
});
