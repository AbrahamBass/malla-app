import { AvailabilityException } from '../domain/availability-exception';
import { Availability } from '../domain/availability-repository';
import { AvailabilityDto, ExceptionDto } from './availability-dto';

function toException({ date, from, to }: ExceptionDto): AvailabilityException {
  return from && to ? { kind: 'time_range', date, from, to } : { kind: 'full_day', date };
}

export function toAvailability(dto: AvailabilityDto): Availability {
  return { ...dto, exceptions: dto.exceptions.map(toException) };
}
