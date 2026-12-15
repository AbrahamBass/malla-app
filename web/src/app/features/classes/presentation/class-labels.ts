import { formatHour } from '../../../shared/ui/format-hour';
import { SeatStatus, SessionStatus } from '../domain/class-session';
import { OfferKind } from '../domain/instructor';

export interface TagAppearance {
  readonly label: string;
  readonly color: string;
}

export const KIND_LABELS: Readonly<Record<OfferKind, string>> = {
  individual: 'Individual',
  group: 'Grupal',
};

export const KIND_OPTIONS: readonly { readonly value: OfferKind; readonly label: string }[] = [
  { value: 'individual', label: KIND_LABELS.individual },
  { value: 'group', label: KIND_LABELS.group },
];

export const SESSION_STATUS_APPEARANCE: Readonly<Record<SessionStatus, TagAppearance>> = {
  open: { label: 'Abierta', color: 'green' },
  cancelled: { label: 'Cancelada', color: 'red' },
};

export const SEAT_STATUS_APPEARANCE: Readonly<Record<SeatStatus, TagAppearance>> = {
  held: { label: 'Reservado', color: 'gold' },
  confirmed: { label: 'Confirmado', color: 'green' },
  cancelled: { label: 'Cancelado', color: 'red' },
};

export function formatHourRange(startHour: number, endHour: number): string {
  return `${formatHour(startHour)} – ${formatHour(endHour)}`;
}
