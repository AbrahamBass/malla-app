import { CashMovement } from './cash-movement';
import { CashSummary, summarize } from './cash-summary';
import { filterMovements, MovementFilter } from './movement-filter';
import { compareMovements } from './movement-order';

export const PAGE_SIZE = 8;

export interface MovementQuery {
  readonly filter: MovementFilter;
  readonly page: number;
}

export interface MovementPage {
  readonly movements: readonly CashMovement[];
  readonly total: number;
  readonly summary: CashSummary;
}

export function pageOf(movements: readonly CashMovement[], query: MovementQuery): MovementPage {
  const matching = filterMovements(movements, query.filter).sort(compareMovements);
  const start = (query.page - 1) * PAGE_SIZE;
  return {
    movements: matching.slice(start, start + PAGE_SIZE),
    total: matching.length,
    summary: summarize(matching),
  };
}
