import { addExceptions } from './add-exceptions';
import { AvailabilityException } from './availability-exception';

const range = { kind: 'time_range', from: '14:00', to: '16:00' } as const;
const fullDay = { kind: 'full_day' } as const;

describe('addExceptions', () => {
  it('adds a time range for every selected date', () => {
    const result = addExceptions([], ['2026-03-05', '2026-03-06'], range);

    expect(result).toEqual([
      { kind: 'time_range', date: '2026-03-05', from: '14:00', to: '16:00' },
      { kind: 'time_range', date: '2026-03-06', from: '14:00', to: '16:00' },
    ]);
  });

  it('adds a full day block for every selected date', () => {
    const result = addExceptions([], ['2026-03-05', '2026-03-06'], fullDay);

    expect(result).toEqual([
      { kind: 'full_day', date: '2026-03-05' },
      { kind: 'full_day', date: '2026-03-06' },
    ]);
  });

  it('replaces the ranges of a date with a full day block', () => {
    const existing: AvailabilityException[] = [
      { kind: 'time_range', date: '2026-03-05', from: '10:00', to: '11:00' },
      { kind: 'time_range', date: '2026-03-06', from: '10:00', to: '11:00' },
    ];

    const result = addExceptions(existing, ['2026-03-05'], fullDay);

    expect(result).toEqual([
      { kind: 'full_day', date: '2026-03-05' },
      { kind: 'time_range', date: '2026-03-06', from: '10:00', to: '11:00' },
    ]);
  });

  it('ignores a range on a date already blocked all day', () => {
    const existing: AvailabilityException[] = [{ kind: 'full_day', date: '2026-03-05' }];

    expect(addExceptions(existing, ['2026-03-05'], range)).toEqual(existing);
  });

  it('ignores an identical range on the same date', () => {
    const existing: AvailabilityException[] = [
      { kind: 'time_range', date: '2026-03-05', from: '14:00', to: '16:00' },
    ];

    expect(addExceptions(existing, ['2026-03-05'], range)).toEqual(existing);
  });

  it('keeps several different ranges on the same date', () => {
    const existing: AvailabilityException[] = [
      { kind: 'time_range', date: '2026-03-05', from: '18:00', to: '19:00' },
    ];

    const result = addExceptions(existing, ['2026-03-05'], range);

    expect(result.map((exception) => exception.kind === 'time_range' && exception.from)).toEqual([
      '14:00',
      '18:00',
    ]);
  });

  it('sorts the result by date', () => {
    const existing: AvailabilityException[] = [{ kind: 'full_day', date: '2026-03-10' }];

    const result = addExceptions(existing, ['2026-03-01'], fullDay);

    expect(result.map((exception) => exception.date)).toEqual(['2026-03-01', '2026-03-10']);
  });

  it('does not mutate the existing list', () => {
    const existing: AvailabilityException[] = [];

    addExceptions(existing, ['2026-03-05'], fullDay);

    expect(existing).toEqual([]);
  });
});
