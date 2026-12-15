import { formatPrice } from '../../../shared/ui/format-price';
import { Instructor, InstructorOffer } from '../domain/instructor';
import { activeOffers } from '../domain/instructor-readiness';
import { KIND_LABELS } from './class-labels';

export const NO_OFFERS_LABEL = 'Sin modalidades activas';

function describeOffer(offer: InstructorOffer): string {
  const price = `${KIND_LABELS[offer.kind]} ${formatPrice(offer.price)}`;
  return offer.kind === 'group' ? `${price} (hasta ${offer.capacity} alumnos)` : price;
}

export function summarizeOffers(instructor: Instructor): string {
  const offers = activeOffers(instructor);
  return offers.length === 0 ? NO_OFFERS_LABEL : offers.map(describeOffer).join(' · ');
}
