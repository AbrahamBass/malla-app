import { IsoDate } from '../../../shared/domain/iso-date';

export type BookingStatusDto = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'noShow';

export interface BookingDto {
  readonly id: string;
  readonly courtId: string;
  readonly date: IsoDate;
  readonly startHour: number;
  readonly endHour: number;
  readonly status: BookingStatusDto;
  readonly totalPrice: number;
  readonly customerName: string;
}

export interface CourtDto {
  readonly id: string;
  readonly name: string;
  readonly category: string;
}
