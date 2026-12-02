import { IsoDate } from '../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { Weekday } from '../../../shared/domain/weekday';

export interface RateDto {
  readonly weekday: Weekday | null;
  readonly date: IsoDate | null;
  readonly from: TimeOfDay | null;
  readonly to: TimeOfDay | null;
  readonly pricePerHour: number;
}
