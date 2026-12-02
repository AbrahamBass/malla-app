import { aRate } from '../testing/a-rate';
import { findConflicts } from './rate-conflicts';
import { FULL_DAY } from './rate-span';

const eveningMonday = aRate({
  target: { kind: 'weekday', weekday: 'monday' },
  span: { kind: 'time_range', from: '18:00', to: '22:00' },
});

describe('findConflicts', () => {
  it('finds a rate of the same weekday whose range overlaps', () => {
    const conflicts = findConflicts([eveningMonday], [{ kind: 'weekday', weekday: 'monday' }], {
      kind: 'time_range',
      from: '20:00',
      to: '23:00',
    });

    expect(conflicts).toEqual([eveningMonday]);
  });

  it('finds a conflict on any of the targets', () => {
    const conflicts = findConflicts(
      [eveningMonday],
      [
        { kind: 'weekday', weekday: 'sunday' },
        { kind: 'weekday', weekday: 'monday' },
      ],
      FULL_DAY,
    );

    expect(conflicts).toEqual([eveningMonday]);
  });

  it('ignores rates of other weekdays', () => {
    expect(
      findConflicts([eveningMonday], [{ kind: 'weekday', weekday: 'tuesday' }], FULL_DAY),
    ).toEqual([]);
  });

  it('ignores ranges that only touch', () => {
    const conflicts = findConflicts([eveningMonday], [{ kind: 'weekday', weekday: 'monday' }], {
      kind: 'time_range',
      from: '22:00',
      to: '23:00',
    });

    expect(conflicts).toEqual([]);
  });

  it('keeps weekday and date rates independent', () => {
    const conflicts = findConflicts(
      [eveningMonday],
      [{ kind: 'date', date: '2026-03-02' }],
      FULL_DAY,
    );

    expect(conflicts).toEqual([]);
  });

  it('finds a conflict between rates of the same date', () => {
    const dateRate = aRate({ target: { kind: 'date', date: '2026-03-02' } });

    expect(findConflicts([dateRate], [{ kind: 'date', date: '2026-03-02' }], FULL_DAY)).toEqual([
      dateRate,
    ]);
  });
});
