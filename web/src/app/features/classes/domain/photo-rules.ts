export const ALLOWED_PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type PhotoRejection = 'IMAGE_INVALID' | 'IMAGE_TOO_LARGE';

export interface PhotoCandidate {
  readonly type: string;
  readonly size: number;
}

export function findPhotoRejection(photo: PhotoCandidate): PhotoRejection | null {
  if (!ALLOWED_PHOTO_TYPES.includes(photo.type)) {
    return 'IMAGE_INVALID';
  }
  return photo.size > MAX_PHOTO_BYTES ? 'IMAGE_TOO_LARGE' : null;
}
