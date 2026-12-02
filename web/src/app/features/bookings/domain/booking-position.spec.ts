import { positionOf } from './booking-position';

const range = { startHour: 8, endHour: 20 };

describe('positionOf', () => {
  it('places an item proportionally inside the range', () => {
    expect(positionOf({ from: '11:00', to: '14:00' }, range)).toEqual({
      topPercent: 25,
      heightPercent: 25,
    });
  });

  it('fills the column for an item covering the whole range', () => {
    expect(positionOf({ from: '08:00', to: '20:00' }, range)).toEqual({
      topPercent: 0,
      heightPercent: 100,
    });
  });

  it('clamps an item that starts before the range', () => {
    expect(positionOf({ from: '06:00', to: '10:00' }, range)).toEqual({
      topPercent: 0,
      heightPercent: expect.closeTo(16.67, 1),
    });
  });

  it('clamps an item that ends after the range', () => {
    const position = positionOf({ from: '18:00', to: '23:00' }, range);

    expect(position.topPercent).toBeCloseTo(83.33, 1);
    expect(position.topPercent + position.heightPercent).toBe(100);
  });

  it('has no height when the item is outside the range', () => {
    expect(positionOf({ from: '21:00', to: '22:00' }, range).heightPercent).toBe(0);
  });
});
