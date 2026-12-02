import { IsoDate } from '../../../shared/domain/iso-date';
import { MovementType } from '../domain/movement-type';

export interface MovementDto {
  readonly id: string;
  readonly date: IsoDate;
  readonly concept: string;
  readonly type: MovementType;
  readonly category: string;
  readonly method: string;
  readonly amount: number;
  readonly source: 'manual' | 'booking';
  readonly voidReason: string | null;
}
