import { TestBed } from '@angular/core/testing';
import { RateOverlapError } from '../domain/rate-overlap-error';
import { FULL_DAY } from '../domain/rate-span';
import { DynamicRatesState } from './dynamic-rates-state';
import { DynamicRatesRepository } from '../domain/dynamic-rates-repository';
import { FakeDynamicRatesRepository } from '../testing/fake-dynamic-rates-repository';
import { INITIAL_DYNAMIC_RATES } from './initial-rates';
import { sampleRates } from '../testing/sample-rates';

describe('DynamicRatesState', () => {
  let state: DynamicRatesState;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DynamicRatesState,
        { provide: INITIAL_DYNAMIC_RATES, useValue: sampleRates() },
        {
          provide: DynamicRatesRepository,
          useValue: new FakeDynamicRatesRepository(sampleRates()),
        },
      ],
    });
    state = TestBed.inject(DynamicRatesState);
  });

  it('shows the saved rates once loaded', async () => {
    await state.load();

    expect(state.rates()).toEqual(sampleRates());
  });

  it('starts with the rates it is given', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        DynamicRatesState,
        { provide: INITIAL_DYNAMIC_RATES, useValue: [] },
        { provide: DynamicRatesRepository, useValue: new FakeDynamicRatesRepository() },
      ],
    });

    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([]);
  });

  it('adds a rate for every target', () => {
    const before = state.rates().length;

    state.add({
      targets: [
        { kind: 'weekday', weekday: 'wednesday' },
        { kind: 'weekday', weekday: 'thursday' },
      ],
      span: FULL_DAY,
      pricePerHour: 70000,
    });

    expect(state.rates().length).toBe(before + 2);
  });

  it('keeps its rates when the new rate overlaps an existing one', () => {
    const before = state.rates();

    expect(() =>
      state.add({
        targets: [{ kind: 'weekday', weekday: 'saturday' }],
        span: FULL_DAY,
        pricePerHour: 1,
      }),
    ).toThrow(RateOverlapError);

    expect(state.rates()).toBe(before);
  });

  it('removes a rate', () => {
    const [first] = state.rates();
    const before = state.rates().length;

    state.remove(first);

    expect(state.rates().length).toBe(before - 1);
    expect(state.rates()).not.toContain(first);
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the rates resolve', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });
});
