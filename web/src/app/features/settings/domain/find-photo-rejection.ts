import { MAX_PHOTOS } from './public-profile';

export const ALLOWED_PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type PhotoRejection = 'INVALID_IMAGE' | 'PHOTO_TOO_LARGE' | 'PHOTO_LIMIT';

export interface PhotoCandidate {
  readonly type: string;
  readonly size: number;
}

export function findPhotoRejection(
  photo: PhotoCandidate,
  currentCount: number,
): PhotoRejection | null {
  if (currentCount >= MAX_PHOTOS) {
    return 'PHOTO_LIMIT';
  }
  if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
    return 'INVALID_IMAGE';
  }
  if (photo.size > MAX_PHOTO_BYTES) {
    return 'PHOTO_TOO_LARGE';
  }
  return null;
}
