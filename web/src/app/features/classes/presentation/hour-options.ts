import { formatHour } from '../../../shared/ui/format-hour';
import { FIRST_END_HOUR, FIRST_HOUR, LAST_HOUR, LAST_START_HOUR } from '../domain/weekly-windows';

export interface HourOption {
  readonly value: number;
  readonly label: string;
}

function hourOptions(first: number, last: number): readonly HourOption[] {
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const value = first + index;
    return { value, label: formatHour(value) };
  });
}

export const START_HOUR_OPTIONS = hourOptions(FIRST_HOUR, LAST_START_HOUR);
export const END_HOUR_OPTIONS = hourOptions(FIRST_END_HOUR, LAST_HOUR);
