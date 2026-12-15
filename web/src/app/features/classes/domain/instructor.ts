import { IsoDate } from '../../../shared/domain/iso-date';
import { Weekday } from '../../../shared/domain/weekday';

export const MAX_NAME_LENGTH = 120;
export const MAX_CATEGORY_LENGTH = 60;
export const MAX_BIO_LENGTH = 240;

export type OfferKind = 'individual' | 'group';

export interface InstructorPhoto {
  readonly id: string;
  readonly position: number;
  readonly url400: string;
  readonly url800: string;
  readonly url1600: string;
}

export interface ScheduleWindow {
  readonly weekday: Weekday;
  readonly startHour: number;
  readonly endHour: number;
}

export interface InstructorOffer {
  readonly id: string;
  readonly kind: OfferKind;
  readonly price: number;
  readonly capacity: number;
  readonly isActive: boolean;
}

export interface Instructor {
  readonly id: string;
  readonly name: string;
  readonly bio: string;
  readonly category: string;
  readonly isActive: boolean;
  readonly photo: InstructorPhoto | null;
  readonly windows: readonly ScheduleWindow[];
  readonly daysOff: readonly IsoDate[];
  readonly offers: readonly InstructorOffer[];
  readonly missing: readonly string[];
}

export interface InstructorDraft {
  readonly name: string;
  readonly bio: string;
  readonly category: string;
  readonly isActive: boolean;
}

export interface InstructorSchedule {
  readonly windows: readonly ScheduleWindow[];
  readonly daysOff: readonly IsoDate[];
}

export interface OfferDraft {
  readonly id: string | null;
  readonly kind: OfferKind;
  readonly price: number;
  readonly capacity: number;
  readonly isActive: boolean;
}
