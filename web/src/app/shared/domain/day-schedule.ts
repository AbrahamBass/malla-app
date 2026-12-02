import { TimeOfDay } from './time-of-day';
import { Weekday } from './weekday';

export interface DaySchedule {
  readonly weekday: Weekday;
  readonly isActive: boolean;
  readonly opensAt: TimeOfDay;
  readonly closesAt: TimeOfDay;
}
