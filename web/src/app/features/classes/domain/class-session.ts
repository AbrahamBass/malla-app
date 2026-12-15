import { IsoDate } from '../../../shared/domain/iso-date';
import { OfferKind } from './instructor';

export type SessionStatus = 'open' | 'cancelled';

export type SeatStatus = 'held' | 'confirmed' | 'cancelled';

export interface ClassSeat {
  readonly id: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly status: SeatStatus;
  readonly seatPrice: number;
  readonly paid: number;
}

export interface ClassSession {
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
  readonly seats: readonly ClassSeat[];
}

export function seatsTaken(session: ClassSession): number {
  return session.seats.filter((seat) => seat.status !== 'cancelled').length;
}

export function isSessionOpen(session: ClassSession): boolean {
  return session.status === 'open';
}

export function canCancelSeat(session: ClassSession, seat: ClassSeat): boolean {
  return isSessionOpen(session) && seat.status !== 'cancelled';
}
