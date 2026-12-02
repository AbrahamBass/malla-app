import { createMovementId, movementSequence, nextMovementId } from './movement-id';

describe('movement ids', () => {
  it('round trips the sequence number', () => {
    expect(movementSequence(createMovementId(12))).toBe(12);
  });

  it('starts at 1 when there are no ids', () => {
    expect(nextMovementId([])).toBe('movement-1');
  });

  it('continues after the highest sequence, not the longest string', () => {
    expect(nextMovementId(['movement-9', 'movement-10', 'movement-2'])).toBe('movement-11');
  });
});
