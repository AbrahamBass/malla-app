import { aRate } from '../testing/a-rate';
import { addRates } from './add-rates';
import { RateOverlapError } from './rate-overlap-error';
import { FULL_DAY } from './rate-span';

const evening = { kind: 'time_range', from: '20:00', to: '22:00' } as const;

describe('addRates', () => {
  it('creates one rate per weekday', () => {
    const result = addRates(
      [],
      [
        { kind: 'weekday', weekday: 'monday' },
        { kind: 'weekday', weekday: 'tuesday' },
      ],
      evening,
      90000,
    );

    expect(result).toEqual([
      { target: { kind: 'weekday', weekday: 'monday' }, span: evening, pricePerHour: 90000 },
      { target: { kind: 'weekday', weekday: 'tuesday' }, span: evening, pricePerHour: 90000 },
    ]);
  });

  it('creates a rate for a specific date', () => {
    const result = addRates([], [{ kind: 'date', date: '2026-12-24' }], FULL_DAY, 120000);

    expect(result).toEqual([
      { target: { kind: 'date', date: '2026-12-24' }, span: FULL_DAY, pricePerHour: 120000 },
    ]);
  });

  it('orders weekdays from Monday to Sunday, then dates, then by start time', () => {
    const existing = [
      aRate({ target: { kind: 'date', date: '2026-12-24' } }),
      aRate({ target: { kind: 'weekday', weekday: 'sunday' } }),
      aRate({ target: { kind: 'weekday', weekday: 'monday' }, span: evening }),
    ];

    const result = addRates(
      existing,
      [{ kind: 'weekday', weekday: 'monday' }],
      {
        kind: 'time_range',
        from: '08:00',
        to: '10:00',
      },
      50000,
    );

    expect(result.map((rate) => rate.target)).toEqual([
      { kind: 'weekday', weekday: 'monday' },
      { kind: 'weekday', weekday: 'monday' },
      { kind: 'weekday', weekday: 'sunday' },
      { kind: 'date', date: '2026-12-24' },
    ]);
    expect(result[0].pricePerHour).toBe(50000);
  });

  it('accepts a range that only touches an existing one', () => {
    const existing = [aRate({ span: { kind: 'time_range', from: '18:00', to: '20:00' } })];

    const result = addRates(existing, [{ kind: 'weekday', weekday: 'monday' }], evening, 90000);

    expect(result).toHaveLength(2);
  });

  it('throws an overlap error carrying the conflicts', () => {
    const existing = [aRate({ span: { kind: 'time_range', from: '18:00', to: '21:00' } })];

    const attempt = () => addRates(existing, [{ kind: 'weekday', weekday: 'monday' }], evening, 1);

    expect(attempt).toThrow(RateOverlapError);
    try {
      attempt();
    } catch (error) {
      expect((error as RateOverlapError).conflicts).toEqual(existing);
    }
  });

  it('adds nothing when any weekday conflicts', () => {
    const existing = [aRate({ target: { kind: 'weekday', weekday: 'tuesday' } })];
    const targets = [
      { kind: 'weekday', weekday: 'monday' },
      { kind: 'weekday', weekday: 'tuesday' },
    ] as const;

    expect(() => addRates(existing, targets, FULL_DAY, 1)).toThrow(RateOverlapError);
    expect(existing).toHaveLength(1);
  });

  it('does not mutate the existing list', () => {
    const existing = [aRate({ target: { kind: 'weekday', weekday: 'tuesday' } })];

    addRates(existing, [{ kind: 'weekday', weekday: 'monday' }], FULL_DAY, 1);

    expect(existing).toHaveLength(1);
  });
});
