import { aMovement } from '../testing/a-movement';
import { compareMovements } from './movement-order';

describe('compareMovements', () => {
  it('puts the newest date first', () => {
    const older = aMovement({ id: 'movement-9', date: '2026-10-01' });
    const newer = aMovement({ id: 'movement-1', date: '2026-10-05' });

    expect([older, newer].sort(compareMovements)).toEqual([newer, older]);
  });

  it('puts the latest registered first within the same date', () => {
    const first = aMovement({ id: 'movement-2' });
    const second = aMovement({ id: 'movement-10' });

    expect([first, second].sort(compareMovements)).toEqual([second, first]);
  });
});
