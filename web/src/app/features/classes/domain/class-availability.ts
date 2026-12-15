import { IsoDate } from '../../../shared/domain/iso-date';
import { OfferKind } from './instructor';

export interface SlotOffer {
  readonly offerId: string;
  readonly kind: OfferKind;
  readonly price: number;
  readonly seatsLeft: number;
}

export interface ClassSlot {
  readonly hour: number;
  readonly offers: readonly SlotOffer[];
}

export interface ClassAvailability {
  readonly instructorId: string;
  readonly date: IsoDate;
  readonly slots: readonly ClassSlot[];
}

export function offersAt(
  availability: ClassAvailability | null,
  hour: number | null,
): readonly SlotOffer[] {
  return availability?.slots.find((slot) => slot.hour === hour)?.offers ?? [];
}
