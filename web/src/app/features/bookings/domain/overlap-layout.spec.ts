import { layoutOverlaps } from './overlap-layout';

const slot = (from: `${number}:${number}`, to: `${number}:${number}`) => ({ from, to });

describe('layoutOverlaps', () => {
  it('gives a lone item the full width', () => {
    expect(layoutOverlaps([slot('10:00', '11:00')])).toEqual([
      { item: slot('10:00', '11:00'), lane: 0, laneCount: 1 },
    ]);
  });

  it('keeps items that only touch in the same lane', () => {
    const result = layoutOverlaps([slot('10:00', '11:00'), slot('11:00', '12:00')]);

    expect(result.map(({ lane, laneCount }) => [lane, laneCount])).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it('puts two simultaneous items side by side', () => {
    const result = layoutOverlaps([slot('10:00', '12:00'), slot('11:00', '13:00')]);

    expect(result.map(({ lane, laneCount }) => [lane, laneCount])).toEqual([
      [0, 2],
      [1, 2],
    ]);
  });

  it('uses three lanes for three simultaneous items', () => {
    const result = layoutOverlaps([
      slot('10:00', '12:00'),
      slot('10:30', '11:30'),
      slot('11:00', '12:30'),
    ]);

    expect(result.map(({ lane }) => lane)).toEqual([0, 1, 2]);
    expect(result.every(({ laneCount }) => laneCount === 3)).toBe(true);
  });

  it('reuses a free lane inside the same cluster', () => {
    const result = layoutOverlaps([
      slot('10:00', '14:00'),
      slot('10:30', '11:30'),
      slot('12:00', '13:00'),
    ]);

    expect(result.map(({ lane }) => lane)).toEqual([0, 1, 1]);
    expect(result.every(({ laneCount }) => laneCount === 2)).toBe(true);
  });

  it('measures each cluster independently', () => {
    const result = layoutOverlaps([
      slot('08:00', '09:00'),
      slot('08:30', '09:30'),
      slot('15:00', '16:00'),
    ]);

    expect(result.map(({ laneCount }) => laneCount)).toEqual([2, 2, 1]);
  });

  it('keeps the original order of the items', () => {
    const items = [slot('15:00', '16:00'), slot('08:00', '09:00')];

    expect(layoutOverlaps(items).map(({ item }) => item)).toEqual(items);
  });

  it('handles an empty list', () => {
    expect(layoutOverlaps([])).toEqual([]);
  });
});
