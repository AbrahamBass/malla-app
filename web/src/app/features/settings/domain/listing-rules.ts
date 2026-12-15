import { CourtListing, PublicProfile } from './public-profile';

export function canToggleListing(profile: PublicProfile): boolean {
  if (profile.hiddenByPlatform) {
    return false;
  }
  return profile.isPublished || profile.canPublish;
}

export function canShowCourt(court: CourtListing): boolean {
  return court.showOnLanding || court.photos.length > 0;
}
