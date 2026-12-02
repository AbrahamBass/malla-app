import { Signal } from '@angular/core';
import { DaySchedule } from '../shared/domain/day-schedule';

export abstract class OpeningHours {
  abstract readonly week: Signal<readonly DaySchedule[]>;
  abstract load(): Promise<void>;
}
