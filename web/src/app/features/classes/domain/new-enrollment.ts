import { IsoDate } from '../../../shared/domain/iso-date';

export const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

export type EnrollmentIssue = 'PHONE_INVALID';

export interface NewEnrollment {
  readonly instructorId: string;
  readonly offerId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly customerPhone: string;
  readonly customerName: string;
}

export function normalizeEnrollment(enrollment: NewEnrollment): NewEnrollment {
  return {
    ...enrollment,
    customerPhone: enrollment.customerPhone.trim(),
    customerName: enrollment.customerName.trim(),
  };
}

export function findEnrollmentIssue(enrollment: NewEnrollment): EnrollmentIssue | null {
  return PHONE_PATTERN.test(enrollment.customerPhone.trim()) ? null : 'PHONE_INVALID';
}
