import { TestBed } from '@angular/core/testing';
import { RateOverlapError } from '../domain/rate-overlap-error';
import { FULL_DAY } from '../domain/rate-span';
import { DynamicRatesState } from './dynamic-rates-state';
import { INITIAL_DYNAMIC_RATES } from './initial-rates';

describe('DynamicRatesState', () => {
  let state: DynamicRatesState;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DynamicRatesState] });
    state = TestBed.inject(DynamicRatesState);
  });

  it('starts with sample rates', () => {
    expect(state.rates().length).toBeGreaterThan(0);
  });

  it('starts with the rates it is given', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [DynamicRatesState, { provide: INITIAL_DYNAMIC_RATES, useValue: [] }],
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
});
