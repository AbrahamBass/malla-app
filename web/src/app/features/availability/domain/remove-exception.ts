import { AvailabilityException, isSameException } from './availability-exception';

export function removeException(
  list: readonly AvailabilityException[],
  target: AvailabilityException,
): AvailabilityException[] {
  return list.filter((exception) => !isSameException(exception, target));
}
