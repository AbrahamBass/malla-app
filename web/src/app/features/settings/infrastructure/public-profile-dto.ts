import { MissingRequirement, ProfilePhoto } from '../domain/public-profile';

export type PublicProfileStatusDto = 'draft' | 'pendingReview' | 'published' | 'rejected';

export interface PublicProfileDto {
  readonly slug: string;
  readonly city: string | null;
  readonly department: string | null;
  readonly address: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly description: string | null;
  readonly sports: readonly string[];
  readonly whatsapp: string | null;
  readonly isListed: boolean;
  readonly status: PublicProfileStatusDto;
  readonly rejectionReason: string | null;
  readonly photos: readonly ProfilePhoto[];
  readonly publicUrl: string | null;
  readonly canSubmit: boolean;
  readonly missing: readonly MissingRequirement[];
}

export interface PublicProfileBodyDto {
  readonly city: string;
  readonly department?: string;
  readonly address: string;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly description: string;
  readonly sports: readonly string[];
  readonly whatsapp: string;
  readonly isListed: boolean;
}
