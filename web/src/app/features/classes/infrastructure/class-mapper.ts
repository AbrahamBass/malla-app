import { ClassAvailability } from '../domain/class-availability';
import { ClassSession } from '../domain/class-session';
import { Instructor, InstructorDraft, InstructorSchedule, OfferDraft } from '../domain/instructor';
import { NewEnrollment } from '../domain/new-enrollment';
import {
  ClassAvailabilityDto,
  ClassSessionDto,
  EnrollmentBodyDto,
  InstructorBodyDto,
  InstructorDto,
  OfferBodyDto,
  ScheduleBodyDto,
} from './class-dto';

export function toInstructor(dto: InstructorDto): Instructor {
  return { ...dto, bio: dto.bio ?? '' };
}

export function toClassSession(dto: ClassSessionDto): ClassSession {
  return dto;
}

export function toClassAvailability(dto: ClassAvailabilityDto): ClassAvailability {
  return dto;
}

export function toInstructorBody(draft: InstructorDraft): InstructorBodyDto {
  return {
    name: draft.name,
    bio: draft.bio,
    category: draft.category,
    isActive: draft.isActive,
  };
}

export function toScheduleBody({ windows, daysOff }: InstructorSchedule): ScheduleBodyDto {
  return {
    windows: windows.map(({ weekday, startHour, endHour }) => ({ weekday, startHour, endHour })),
    daysOff,
  };
}

export function toOffersBody(offers: readonly OfferDraft[]): { offers: OfferBodyDto[] } {
  return {
    offers: offers.map(({ id, kind, price, capacity, isActive }) => ({
      id,
      kind,
      price,
      capacity,
      isActive,
    })),
  };
}

export function toEnrollmentBody(enrollment: NewEnrollment): EnrollmentBodyDto {
  const { customerName, ...fields } = enrollment;
  return customerName === '' ? fields : { ...fields, customerName };
}
