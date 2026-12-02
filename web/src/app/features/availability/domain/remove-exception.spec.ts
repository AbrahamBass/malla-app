import { AvailabilityException } from './availability-exception';
import { removeException } from './remove-exception';

const list: readonly AvailabilityException[] = [
  { kind: 'full_day', date: '2026-03-05' },
  { kind: 'time_range', date: '2026-03-05', from: '14:00', to: '16:00' },
  { kind: 'time_range', date: '2026-03-05', from: '18:00', to: '19:00' },
];

describe('removeException', () => {
  it('removes only the matching full day block', () => {
    const result = removeException(list, { kind: 'full_day', date: '2026-03-05' });

    expect(result).toEqual([list[1], list[2]]);
  });

  it('removes only the matching time range', () => {
    const result = removeException(list, list[1]);

    expect(result).toEqual([list[0], list[2]]);
  });

  it('returns the same content when nothing matches', () => {
    const result = removeException(list, { kind: 'full_day', date: '2026-04-01' });

    expect(result).toEqual(list);
  });
});
