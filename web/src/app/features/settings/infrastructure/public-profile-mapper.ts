import { PublicProfile, PublicProfileDraft, PublicProfileStatus } from '../domain/public-profile';
import {
  PublicProfileBodyDto,
  PublicProfileDto,
  PublicProfileStatusDto,
} from './public-profile-dto';

const STATUSES: Readonly<Record<PublicProfileStatusDto, PublicProfileStatus>> = {
  draft: 'draft',
  pendingReview: 'pending_review',
  published: 'published',
  rejected: 'rejected',
};

export function toPublicProfile(dto: PublicProfileDto): PublicProfile {
  return {
    ...dto,
    city: dto.city ?? '',
    address: dto.address ?? '',
    description: dto.description ?? '',
    whatsapp: dto.whatsapp ?? '',
    status: STATUSES[dto.status],
    photos: [...dto.photos].sort((first, second) => first.position - second.position),
  };
}

export function toPublicProfileBody(draft: PublicProfileDraft): PublicProfileBodyDto {
  return {
    city: draft.city,
    department: draft.department ?? undefined,
    address: draft.address,
    latitude: draft.latitude ?? undefined,
    longitude: draft.longitude ?? undefined,
    description: draft.description,
    sports: draft.sports,
    whatsapp: draft.whatsapp,
    isListed: draft.isListed,
  };
}
