import { aCourtListing, anImage, aPublicProfile } from '../testing/a-public-profile';
import { canShowCourt, canToggleListing } from './listing-rules';

describe('canToggleListing', () => {
  it('allows publishing when the profile is complete', () => {
    expect(canToggleListing(aPublicProfile({ canPublish: true }))).toBe(true);
  });

  it('does not allow publishing while something is missing', () => {
    expect(canToggleListing(aPublicProfile({ canPublish: false, isPublished: false }))).toBe(false);
  });

  it('allows unpublishing even when the profile is no longer complete', () => {
    expect(canToggleListing(aPublicProfile({ canPublish: false, isPublished: true }))).toBe(true);
  });

  it('never allows the toggle when the platform hid the center', () => {
    const hidden = aPublicProfile({ hiddenByPlatform: true, canPublish: true, isPublished: true });

    expect(canToggleListing(hidden)).toBe(false);
  });
});

describe('canShowCourt', () => {
  it('does not allow showing a court without photos', () => {
    expect(canShowCourt(aCourtListing({ photos: [], showOnLanding: false }))).toBe(false);
  });

  it('allows showing a court with one photo', () => {
    expect(canShowCourt(aCourtListing({ photos: [anImage()], showOnLanding: false }))).toBe(true);
  });

  it('allows hiding a shown court even without photos', () => {
    expect(canShowCourt(aCourtListing({ photos: [], showOnLanding: true }))).toBe(true);
  });
});
