import { MAX_CENTER_IMAGES, MAX_COURT_IMAGES } from './public-profile';

export type ImageOwner =
  { readonly kind: 'center' } | { readonly kind: 'court'; readonly courtId: string };

export const CENTER_OWNER: ImageOwner = { kind: 'center' };

export function courtOwner(courtId: string): ImageOwner {
  return { kind: 'court', courtId };
}

export function ownerKey(owner: ImageOwner): string {
  return owner.kind === 'center' ? 'center' : `court:${owner.courtId}`;
}

export function maxImagesOf(owner: ImageOwner): number {
  return owner.kind === 'center' ? MAX_CENTER_IMAGES : MAX_COURT_IMAGES;
}
