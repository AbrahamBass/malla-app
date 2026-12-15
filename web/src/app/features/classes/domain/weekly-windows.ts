import { WEEKDAYS, Weekday } from '../../../shared/domain/weekday';
import { ScheduleWindow } from './instructor';

export const FIRST_HOUR = 0;
export const LAST_START_HOUR = 23;
export const FIRST_END_HOUR = 1;
export const LAST_HOUR = 24;

const DEFAULT_START_HOUR = 8;
const DEFAULT_WINDOW_HOURS = 2;

export interface HourWindow {
  readonly startHour: number;
  readonly endHour: number;
}

export type WeekWindows = Readonly<Record<Weekday, readonly HourWindow[]>>;

export type WindowIssue = 'INVALID_RANGE' | 'OVERLAPPING_WINDOWS';

export function emptyWeek(): WeekWindows {
  return {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  };
}

export function toWeekWindows(windows: readonly ScheduleWindow[]): WeekWindows {
  const week: Record<Weekday, HourWindow[]> = {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  };
  for (const { weekday, startHour, endHour } of windows) {
    week[weekday].push({ startHour, endHour });
  }
  return week;
}

export function toScheduleWindows(week: WeekWindows): ScheduleWindow[] {
  return WEEKDAYS.flatMap((weekday) =>
    week[weekday].map(({ startHour, endHour }) => ({ weekday, startHour, endHour })),
  );
}

export function addWindow(week: WeekWindows, weekday: Weekday): WeekWindows {
  const day = week[weekday];
  const start =
    day.length === 0 ? DEFAULT_START_HOUR : Math.max(...day.map((window) => window.endHour));
  if (start >= LAST_HOUR) {
    return week;
  }
  const window = { startHour: start, endHour: Math.min(start + DEFAULT_WINDOW_HOURS, LAST_HOUR) };
  return { ...week, [weekday]: [...day, window] };
}

export function removeWindow(week: WeekWindows, weekday: Weekday, index: number): WeekWindows {
  return { ...week, [weekday]: week[weekday].filter((_, current) => current !== index) };
}

export function changeWindow(
  week: WeekWindows,
  weekday: Weekday,
  index: number,
  change: Partial<HourWindow>,
): WeekWindows {
  const day = week[weekday].map((window, current) =>
    current === index ? { ...window, ...change } : window,
  );
  return { ...week, [weekday]: day };
}

function isRangeValid({ startHour, endHour }: HourWindow): boolean {
  const isStartValid = Number.isInteger(startHour) && startHour >= FIRST_HOUR;
  const isEndValid = Number.isInteger(endHour) && endHour <= LAST_HOUR;
  return isStartValid && isEndValid && startHour <= LAST_START_HOUR && startHour < endHour;
}

function hasOverlap(windows: readonly HourWindow[]): boolean {
  const ordered = [...windows].sort((first, second) => first.startHour - second.startHour);
  return ordered.some(
    (window, index) => index > 0 && ordered[index - 1].endHour > window.startHour,
  );
}

export function findDayIssue(windows: readonly HourWindow[]): WindowIssue | null {
  if (!windows.every(isRangeValid)) {
    return 'INVALID_RANGE';
  }
  return hasOverlap(windows) ? 'OVERLAPPING_WINDOWS' : null;
}

export function findWindowIssue(week: WeekWindows): WindowIssue | null {
  const issues = WEEKDAYS.map((weekday) => findDayIssue(week[weekday]));
  return issues.find((issue) => issue === 'INVALID_RANGE') ?? issues.find(Boolean) ?? null;
}
