import { IsoDate } from '../../../shared/domain/iso-date';
import { CashMovement } from './cash-movement';
import { MovementCategory } from './movement-category';
import { MovementType } from './movement-type';
import { PaymentMethod } from './payment-method';

export interface MovementFilter {
  readonly from: IsoDate | null;
  readonly to: IsoDate | null;
  readonly type: MovementType | null;
  readonly method: PaymentMethod | null;
  readonly category: MovementCategory | null;
  readonly search: string;
}

export const EMPTY_FILTER: MovementFilter = {
  from: null,
  to: null,
  type: null,
  method: null,
  category: null,
  search: '',
};

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function filterMovements(
  movements: readonly CashMovement[],
  filter: MovementFilter,
): CashMovement[] {
  const search = normalize(filter.search);
  return movements.filter(
    (movement) =>
      (filter.from === null || movement.date >= filter.from) &&
      (filter.to === null || movement.date <= filter.to) &&
      (filter.type === null || movement.type === filter.type) &&
      (filter.method === null || movement.method === filter.method) &&
      (filter.category === null || movement.category === filter.category) &&
      (search === '' || normalize(movement.concept).includes(search)),
  );
}
