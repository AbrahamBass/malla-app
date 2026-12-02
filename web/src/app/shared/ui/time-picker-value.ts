import { splitTime, TimeOfDay, toTimeOfDay } from '../domain/time-of-day';

export function timeToDate(time: TimeOfDay): Date {
  const { hours, minutes } = splitTime(time);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function dateToTime(date: Date): TimeOfDay {
  return toTimeOfDay({ hours: date.getHours(), minutes: date.getMinutes() });
}
