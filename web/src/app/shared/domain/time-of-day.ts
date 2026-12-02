export type TimeOfDay = `${number}:${number}`;

export interface TimeParts {
  readonly hours: number;
  readonly minutes: number;
}

export const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const TIME_PART_LENGTH = 2;

export const MINUTES_PER_DAY = MINUTES_PER_HOUR * HOURS_PER_DAY;

export function splitTime(time: TimeOfDay): TimeParts {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

export function toTimeOfDay({ hours, minutes }: TimeParts): TimeOfDay {
  const pad = (value: number) => String(value).padStart(TIME_PART_LENGTH, '0');
  return `${pad(hours)}:${pad(minutes)}` as TimeOfDay;
}

export function timeToMinutes(time: TimeOfDay): number {
  const { hours, minutes } = splitTime(time);
  return hours * MINUTES_PER_HOUR + minutes;
}

export function isValidRange(from: TimeOfDay, to: TimeOfDay): boolean {
  return timeToMinutes(from) < timeToMinutes(to);
}
