export function isValidPricePerHour(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value > 0;
}
