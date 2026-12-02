import { DaySchedule } from '../../../shared/domain/day-schedule';
import { IsoDate } from '../../../shared/domain/iso-date';
import { AvailabilityException, ExceptionRule } from './availability-exception';

export interface WeeklySettings {
  readonly maxDaysAhead: number;
  readonly week: readonly DaySchedule[];
}

export interface Availability extends WeeklySettings {
  readonly exceptions: readonly AvailabilityException[];
}

export abstract class AvailabilityRepository {
  abstract load(): Promise<Availability>;
  abstract saveSchedule(settings: WeeklySettings): Promise<Availability>;
  abstract block(dates: readonly IsoDate[], rule: ExceptionRule): Promise<Availability>;
  abstract unblock(exception: AvailabilityException): Promise<Availability>;
}
