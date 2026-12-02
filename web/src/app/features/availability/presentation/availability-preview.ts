import { isoDateInDays } from '../../../shared/domain/iso-date';
import { AvailabilityException } from '../domain/availability-exception';

export const INITIAL_MAX_DAYS_AHEAD = 5;

export function createInitialExceptions(): readonly AvailabilityException[] {
  return [
    { kind: 'full_day', date: isoDateInDays(3) },
    { kind: 'time_range', date: isoDateInDays(7), from: '14:00', to: '16:00' },
  ];
}
