import { IsoDate } from '../../../shared/domain/iso-date';
import { Weekday } from '../../../shared/domain/weekday';
import { OfferKind } from '../domain/instructor';
import { SeatStatus, SessionStatus } from '../domain/class-session';

export interface InstructorPhotoDto {
  readonly id: string;
  readonly position: number;
  readonly url400: string;
  readonly url800: string;
  readonly url1600: string;
}

export interface ScheduleWindowDto {
  readonly weekday: Weekday;
  readonly startHour: number;
  readonly endHour: number;
}

export interface InstructorOfferDto {
  readonly id: string;
  readonly kind: OfferKind;
  readonly price: number;
  readonly capacity: number;
  readonly isActive: boolean;
}

export interface InstructorDto {
  readonly id: string;
  readonly name: string;
  readonly bio: string | null;
  readonly category: string;
  readonly isActive: boolean;
  readonly photo: InstructorPhotoDto | null;
  readonly windows: readonly ScheduleWindowDto[];
  readonly daysOff: readonly IsoDate[];
  readonly offers: readonly InstructorOfferDto[];
  readonly missing: readonly string[];
}

export interface InstructorBodyDto {
  readonly name: string;
  readonly bio: string;
  readonly category: string;
  readonly isActive: boolean;
}

export interface ScheduleBodyDto {
  readonly windows: readonly ScheduleWindowDto[];
  readonly daysOff: readonly IsoDate[];
}

export interface OfferBodyDto {
  readonly id: string | null;
  readonly kind: OfferKind;
  readonly price: number;
  readonly capacity: number;
  readonly isActive: boolean;
}

export interface ClassSeatDto {
  readonly id: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly status: SeatStatus;
  readonly seatPrice: number;
  readonly paid: number;
}

export interface ClassSessionDto {
  readonly id: string;
  readonly instructorId: string;
  readonly instructorName: string;
  readonly courtId: string;
  readonly courtName: string;
  readonly bookingId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly kind: OfferKind;
  readonly capacity: number;
  readonly status: SessionStatus;
  readonly seats: readonly ClassSeatDto[];
}

export interface SlotOfferDto {
  readonly offerId: string;
  readonly kind: OfferKind;
  readonly price: number;
  readonly seatsLeft: number;
}

export interface ClassAvailabilityDto {
  readonly instructorId: string;
  readonly date: IsoDate;
  readonly slots: readonly { readonly hour: number; readonly offers: readonly SlotOfferDto[] }[];
}

export interface EnrollmentBodyDto {
  readonly instructorId: string;
  readonly offerId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly customerPhone: string;
  readonly customerName?: string;
}
