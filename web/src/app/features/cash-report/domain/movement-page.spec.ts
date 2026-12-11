import { aMovement } from '../testing/a-movement';
import { EMPTY_FILTER } from './movement-filter';
import { pageOf } from './movement-page';

describe('pageOf', () => {
  const movements = Array.from({ length: 10 }, (_, index) =>
    aMovement({ id: `movement-${index + 1}`, amount: 100 }),
  );

  it('keeps the rest for the next page', () => {
    expect(pageOf(movements, { filter: EMPTY_FILTER, page: 2 }).movements).toHaveLength(2);
  });

  it('totals every matching movement, not only the page', () => {
    const page = pageOf(movements, { filter: EMPTY_FILTER, page: 1 });

    expect(page.total).toBe(10);
    expect(page.summary.expense).toBe(1000);
  });
});
