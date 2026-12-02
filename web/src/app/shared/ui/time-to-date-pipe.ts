import { Pipe, PipeTransform } from '@angular/core';
import { TimeOfDay } from '../domain/time-of-day';
import { timeToDate } from './time-picker-value';

@Pipe({ name: 'timeToDate' })
export class TimeToDatePipe implements PipeTransform {
  transform(time: TimeOfDay): Date {
    return timeToDate(time);
  }
}
