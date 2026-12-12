import type { OpeningHours } from './types';

const weekOrder = [1, 2, 3, 4, 5, 6, 0] as const;
const shortNames: Record<number, string> = { 0: 'Dom', 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb' };
const schemaNames: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function weekdayIndex(weekday: number | string): number {
  if (typeof weekday === 'number') {
    return weekday;
  }
  const byName = dayNames.indexOf(weekday.trim().toLowerCase());
  return byName >= 0 ? byName : Number.parseInt(weekday, 10);
}

export function formatTime(value: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) {
    return value;
  }
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 && hours < 24 ? 'p. m.' : 'a. m.';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

export interface HoursGroup {
  days: string;
  range: string;
}

export function summarizeHours(hours: OpeningHours[]): HoursGroup[] {
  const byDay = new Map<number, string>();
  for (const entry of hours) {
    byDay.set(weekdayIndex(entry.weekday), `${formatTime(entry.opensAt)} a ${formatTime(entry.closesAt)}`);
  }

  const groups: { start: number; end: number; range: string }[] = [];
  weekOrder.forEach((day, index) => {
    const range = byDay.get(day);
    if (!range) {
      return;
    }
    const last = groups[groups.length - 1];
    if (last && last.range === range && last.end === index - 1) {
      last.end = index;
    } else {
      groups.push({ start: index, end: index, range });
    }
  });

  return groups.map((group) => {
    const first = shortNames[weekOrder[group.start] as number] as string;
    const last = shortNames[weekOrder[group.end] as number] as string;
    const days =
      group.start === group.end ? first : group.end === group.start + 1 ? `${first} y ${last}` : `${first} a ${last}`;
    return { days, range: group.range };
  });
}

export function toSchemaDay(weekday: number | string): string | undefined {
  return schemaNames[weekdayIndex(weekday)];
}
