import { aCourtListing, anImage, aPublicProfile } from '../testing/a-public-profile';
import { CENTER_OWNER, courtOwner, maxImagesOf, ownerKey } from './image-owner';
import { imagesOf, withImages } from './public-profile-images';

describe('image owners', () => {
  it('identifies the center and each court with a different key', () => {
    expect(ownerKey(CENTER_OWNER)).toBe('center');
    expect(ownerKey(courtOwner('c1'))).toBe('court:c1');
    expect(ownerKey(courtOwner('c2'))).not.toBe(ownerKey(courtOwner('c1')));
  });

  it('allows 6 photos for the center and 5 for a court', () => {
    expect(maxImagesOf(CENTER_OWNER)).toBe(6);
    expect(maxImagesOf(courtOwner('c1'))).toBe(5);
  });
});

describe('imagesOf', () => {
  const profile = aPublicProfile({
    centerPhotos: [anImage({ id: 'center' })],
    courts: [
      aCourtListing({ courtId: 'c1', photos: [anImage({ id: 'one' })] }),
      aCourtListing({ courtId: 'c2', photos: [anImage({ id: 'two' })] }),
    ],
  });

  it('reads the photos of the center', () => {
    expect(imagesOf(profile, CENTER_OWNER).map((image) => image.id)).toEqual(['center']);
  });

  it('reads the photos of one court', () => {
    expect(imagesOf(profile, courtOwner('c2')).map((image) => image.id)).toEqual(['two']);
  });

  it('has no photos for an unknown court or without a profile', () => {
    expect(imagesOf(profile, courtOwner('zzz'))).toEqual([]);
    expect(imagesOf(null, CENTER_OWNER)).toEqual([]);
  });
});

describe('withImages', () => {
  const profile = aPublicProfile({
    courts: [aCourtListing({ courtId: 'c1' }), aCourtListing({ courtId: 'c2' })],
  });
  const images = [anImage({ id: 'new' })];

  it('replaces the photos of the center only', () => {
    const changed = withImages(profile, CENTER_OWNER, images);

    expect(changed.centerPhotos).toBe(images);
    expect(changed.courts).toBe(profile.courts);
  });

  it('replaces the photos of one court only', () => {
    const changed = withImages(profile, courtOwner('c2'), images);

    expect(changed.courts[1].photos).toBe(images);
    expect(changed.courts[0]).toBe(profile.courts[0]);
    expect(changed.centerPhotos).toBe(profile.centerPhotos);
  });
});
