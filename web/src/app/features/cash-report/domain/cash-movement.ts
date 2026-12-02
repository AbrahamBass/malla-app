import { IsoDate } from '../../../shared/domain/iso-date';
import { MovementCategory } from './movement-category';
import { MovementType } from './movement-type';
import { PaymentMethod } from './payment-method';

export type MovementSource = 'manual' | 'booking';

interface MovementBase {
  readonly id: string;
  readonly date: IsoDate;
  readonly concept: string;
  readonly type: MovementType;
  readonly category: MovementCategory;
  readonly method: PaymentMethod;
  readonly amount: number;
  readonly source: MovementSource;
}

export interface ActiveMovement extends MovementBase {
  readonly status: 'active';
}

export interface VoidedMovement extends MovementBase {
  readonly status: 'voided';
  readonly voidReason: string;
}

export type CashMovement = ActiveMovement | VoidedMovement;

export function isActiveMovement(movement: CashMovement): movement is ActiveMovement {
  return movement.status === 'active';
}
