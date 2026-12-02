export const MIN_DAYS_AHEAD = 0;
export const MAX_DAYS_AHEAD = 365;

export function isValidMaxDaysAhead(value: number | null): value is number {
  return (
    value !== null && Number.isInteger(value) && value >= MIN_DAYS_AHEAD && value <= MAX_DAYS_AHEAD
  );
}
