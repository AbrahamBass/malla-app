import { MovementType } from '../domain/movement-type';
import { MovementDto } from './movement-dto';

export interface CashTotalDto {
  readonly type: MovementType;
  readonly method: string;
  readonly total: number;
}

export interface MovementPageDto {
  readonly items: readonly MovementDto[];
  readonly total: number;
  readonly totals: readonly CashTotalDto[];
}
