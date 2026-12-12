export const MAX_PHOTOS = 8;
export const MAX_SPORTS = 6;
export const MAX_SPORT_LENGTH = 30;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const WHATSAPP_PATTERN = /^\d{10,15}$/;

export type PublicProfileStatus = 'draft' | 'pending_review' | 'published' | 'rejected';

export type MissingRequirement =
  'city' | 'address' | 'description' | 'whatsapp' | 'sport' | 'photo';

export interface ProfilePhoto {
  readonly id: string;
  readonly position: number;
  readonly url400: string;
  readonly url800: string;
  readonly url1600: string;
}

export interface PublicProfileDraft {
  readonly city: string;
  readonly department: string | null;
  readonly address: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly description: string;
  readonly sports: readonly string[];
  readonly whatsapp: string;
  readonly isListed: boolean;
}

export interface PublicProfile extends PublicProfileDraft {
  readonly slug: string;
  readonly status: PublicProfileStatus;
  readonly rejectionReason: string | null;
  readonly photos: readonly ProfilePhoto[];
  readonly publicUrl: string | null;
  readonly canSubmit: boolean;
  readonly missing: readonly MissingRequirement[];
}
