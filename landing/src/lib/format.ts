import type { OpeningHours, Weekday } from './types';

/** Colombian pesos with a dot as thousands separator, no decimals: 60000 -> "$60.000". */
export function formatPrice(value: number): string {
  const rounded = Math.round(value);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}$${digits}`;
}

export function formatPricePerHour(value: number): string {
  return `${formatPrice(value)} / hora`;
}

export function formatPriceFrom(value: number | null): string {
  return value === null ? 'Consulta el precio' : `Desde ${formatPrice(value)}/h`;
}

/** "06:00" -> "6:00 a. m.", "23:30" -> "11:30 p. m.", "00:00" -> "12:00 a. m.". */
export function formatTime(value: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) {
    return value;
  }
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours % 24 >= 12 ? 'p. m.' : 'a. m.';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

export const weekdayOrder: readonly Weekday[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const weekdayLabels: Record<Weekday, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

const schemaDays: Record<Weekday, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export interface HoursRow {
  weekday: Weekday;
  label: string;
  /** Null when the center is closed that day. */
  range: string | null;
}

/** Always seven rows, Monday first, so the table never jumps. */
export function buildHoursRows(hours: OpeningHours[]): HoursRow[] {
  return weekdayOrder.map((weekday) => {
    const entry = hours.find((item) => item.weekday === weekday);
    return {
      weekday,
      label: weekdayLabels[weekday],
      range: entry ? `${formatTime(entry.opensAt)} – ${formatTime(entry.closesAt)}` : null,
    };
  });
}

export function buildOpeningHoursSpecification(hours: OpeningHours[]): object[] {
  return weekdayOrder.flatMap((weekday) => {
    const entry = hours.find((item) => item.weekday === weekday);
    return entry
      ? [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: schemaDays[weekday],
            opens: entry.opensAt.slice(0, 5),
            closes: entry.closesAt.slice(0, 5),
          },
        ]
      : [];
  });
}

export function priceRange(prices: number[]): { min: number; max: number } | null {
  const valid = prices.filter((price) => Number.isFinite(price) && price > 0);
  return valid.length === 0 ? null : { min: Math.min(...valid), max: Math.max(...valid) };
}
