import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { IsoDate } from '../../../shared/domain/iso-date';

export interface ExceptionDto {
  readonly date: IsoDate;
  readonly from: TimeOfDay | null;
  readonly to: TimeOfDay | null;
}

export interface AvailabilityDto {
  readonly maxDaysAhead: number;
  readonly week: readonly DaySchedule[];
  readonly exceptions: readonly ExceptionDto[];
}
