import { ImageOwner } from '../domain/image-owner';
import {
  CourtListing,
  ProfileImage,
  PublicProfile,
  PublicProfileDraft,
} from '../domain/public-profile';
import {
  CourtListingDto,
  ImageOrderBodyDto,
  ImageOwnerDto,
  PublicProfileBodyDto,
  PublicProfileDto,
} from './public-profile-dto';

function inOrder(images: readonly ProfileImage[]): readonly ProfileImage[] {
  return [...images].sort((first, second) => first.position - second.position);
}

function toCourtListing(dto: CourtListingDto): CourtListing {
  return { ...dto, photos: inOrder(dto.photos) };
}

export function toPublicProfile(dto: PublicProfileDto): PublicProfile {
  return {
    ...dto,
    city: dto.city ?? '',
    address: dto.address ?? '',
    description: dto.description ?? '',
    whatsapp: dto.whatsapp ?? '',
    centerPhotos: inOrder(dto.centerPhotos),
    courts: dto.courts.map(toCourtListing),
  };
}

export function toPublicProfileBody(draft: PublicProfileDraft): PublicProfileBodyDto {
  return {
    city: draft.city,
    address: draft.address,
    description: draft.description,
    whatsapp: draft.whatsapp,
    isPublished: draft.isPublished,
  };
}

export function toImageOwnerDto(owner: ImageOwner): ImageOwnerDto {
  return owner.kind === 'center'
    ? { ownerType: 'center' }
    : { ownerType: 'court', ownerId: owner.courtId };
}

export function toImageOrderBody(owner: ImageOwner, ids: readonly string[]): ImageOrderBodyDto {
  return { ...toImageOwnerDto(owner), ids };
}
