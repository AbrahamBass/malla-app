import { ImageOwner, maxImagesOf } from './image-owner';

export const ALLOWED_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ImageRejection = 'IMAGE_INVALID' | 'IMAGE_TOO_LARGE' | 'IMAGE_LIMIT';

export interface ImageCandidate {
  readonly type: string;
  readonly size: number;
}

export function findImageRejection(
  image: ImageCandidate,
  owner: ImageOwner,
  currentCount: number,
): ImageRejection | null {
  if (currentCount >= maxImagesOf(owner)) {
    return 'IMAGE_LIMIT';
  }
  if (!ALLOWED_IMAGE_TYPES.includes(image.type)) {
    return 'IMAGE_INVALID';
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return 'IMAGE_TOO_LARGE';
  }
  return null;
}
