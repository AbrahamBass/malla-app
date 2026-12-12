import { TestBed } from '@angular/core/testing';
import { AvailabilityRepository } from '../domain/availability-repository';
import { FakeAvailabilityRepository } from '../testing/fake-availability-repository';
import { ExceptionsState } from './exceptions-state';

describe('ExceptionsState', () => {
  let state: ExceptionsState;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ExceptionsState,
        {
          provide: AvailabilityRepository,
          useValue: new FakeAvailabilityRepository([{ kind: 'full_day', date: '2026-12-24' }]),
        },
      ],
    });
    state = TestBed.inject(ExceptionsState);
  });

  it('shows the saved exceptions once loaded', async () => {
    await state.load();

    expect(state.exceptions()).toEqual([{ kind: 'full_day', date: '2026-12-24' }]);
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the exceptions resolve', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('does not show the loading state when it adds an exception', async () => {
    await state.load();

    const adding = state.add(['2026-12-25'], { kind: 'full_day' });

    expect(state.isLoading()).toBe(false);
    await adding;
  });
});
