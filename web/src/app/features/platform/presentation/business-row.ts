import { formatFullDay } from '../../../shared/ui/format-date';
import { Business } from '../domain/business';
import { toAccessLabel } from '../domain/business-access';
import { ACCESS_TAGS, LISTING_TAGS, TagLabel } from './platform-labels';

export interface BusinessRow {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly access: TagLabel;
  readonly listing: TagLabel;
  readonly daysLeft: string;
  readonly validUntil: string;
  readonly hasPaid: string;
}

export const NO_VALUE = '—';

export function formatDaysLeft(business: Business): string {
  return business.access === 'blocked' ? NO_VALUE : String(business.daysLeft);
}

export function toBusinessRow(business: Business): BusinessRow {
  return {
    id: business.id,
    name: business.name,
    username: business.ownerUsername ?? NO_VALUE,
    access: ACCESS_TAGS[toAccessLabel(business)],
    listing: LISTING_TAGS[business.listing],
    daysLeft: formatDaysLeft(business),
    validUntil: business.validUntil ? formatFullDay(business.validUntil) : NO_VALUE,
    hasPaid: business.hasPaid ? 'Sí' : 'No',
  };
}
