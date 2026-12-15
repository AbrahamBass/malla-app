export const MAX_CENTER_IMAGES = 6;
export const MAX_COURT_IMAGES = 5;
export const MAX_CITY_LENGTH = 80;
export const MAX_ADDRESS_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const WHATSAPP_PATTERN = /^\d{10,15}$/;

export interface ProfileImage {
  readonly id: string;
  readonly position: number;
  readonly url400: string;
  readonly url800: string;
  readonly url1600: string;
}

export interface CourtListing {
  readonly courtId: string;
  readonly name: string;
  readonly category: string;
  readonly showOnLanding: boolean;
  readonly photos: readonly ProfileImage[];
}

export interface PublicProfileDraft {
  readonly city: string;
  readonly address: string;
  readonly description: string;
  readonly whatsapp: string;
  readonly isPublished: boolean;
}

export interface PublicProfile extends PublicProfileDraft {
  readonly slug: string;
  readonly hiddenByPlatform: boolean;
  readonly publicUrl: string | null;
  readonly canPublish: boolean;
  readonly missing: readonly string[];
  readonly centerPhotos: readonly ProfileImage[];
  readonly courts: readonly CourtListing[];
}
