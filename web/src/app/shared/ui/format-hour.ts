import { splitTime, TimeOfDay } from '../domain/time-of-day';

const HOURS_PER_HALF_DAY = 12;
const HOURS_PER_DAY = 24;
const TIME_PART_LENGTH = 2;

function meridiemOf(hour: number): 'AM' | 'PM' {
  return hour % HOURS_PER_DAY < HOURS_PER_HALF_DAY ? 'AM' : 'PM';
}

function twelveHourOf(hour: number): number {
  return hour % HOURS_PER_HALF_DAY || HOURS_PER_HALF_DAY;
}

export function formatHour(hour: number): string {
  return `${twelveHourOf(hour)} ${meridiemOf(hour)}`;
}

export function formatTime(time: TimeOfDay): string {
  const { hours, minutes } = splitTime(time);
  const paddedMinutes = String(minutes).padStart(TIME_PART_LENGTH, '0');
  return `${twelveHourOf(hours)}:${paddedMinutes} ${meridiemOf(hours)}`;
}
