import { ProfileImage } from '../domain/public-profile';

export interface CourtListingDto {
  readonly courtId: string;
  readonly name: string;
  readonly category: string;
  readonly showOnLanding: boolean;
  readonly photos: readonly ProfileImage[];
}

export interface PublicProfileDto {
  readonly slug: string;
  readonly city: string | null;
  readonly address: string | null;
  readonly description: string | null;
  readonly whatsapp: string | null;
  readonly isPublished: boolean;
  readonly hiddenByPlatform: boolean;
  readonly publicUrl: string | null;
  readonly canPublish: boolean;
  readonly missing: readonly string[];
  readonly centerPhotos: readonly ProfileImage[];
  readonly courts: readonly CourtListingDto[];
}

export interface PublicProfileBodyDto {
  readonly city: string;
  readonly address: string;
  readonly description: string;
  readonly whatsapp: string;
  readonly isPublished: boolean;
}

export interface ImageOwnerDto {
  readonly ownerType: 'center' | 'court';
  readonly ownerId?: string;
}

export interface ImageOrderBodyDto extends ImageOwnerDto {
  readonly ids: readonly string[];
}
