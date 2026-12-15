import { ImageOwner } from './image-owner';
import { ProfileImage, PublicProfile } from './public-profile';

const NO_IMAGES: readonly ProfileImage[] = [];

export function imagesOf(
  profile: PublicProfile | null,
  owner: ImageOwner,
): readonly ProfileImage[] {
  if (profile === null) {
    return NO_IMAGES;
  }
  if (owner.kind === 'center') {
    return profile.centerPhotos;
  }
  return profile.courts.find((court) => court.courtId === owner.courtId)?.photos ?? NO_IMAGES;
}

export function withImages(
  profile: PublicProfile,
  owner: ImageOwner,
  images: readonly ProfileImage[],
): PublicProfile {
  if (owner.kind === 'center') {
    return { ...profile, centerPhotos: images };
  }
  const courts = profile.courts.map((court) =>
    court.courtId === owner.courtId ? { ...court, photos: images } : court,
  );
  return { ...profile, courts };
}
