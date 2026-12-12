import { aPhoto, aPublicProfile } from '../testing/a-public-profile';
import { PublicProfileDto } from './public-profile-dto';
import { toPublicProfile, toPublicProfileBody } from './public-profile-mapper';

function aDto(overrides: Partial<PublicProfileDto> = {}): PublicProfileDto {
  return { ...aPublicProfile(), status: 'draft', ...overrides };
}

describe('public profile mapper', () => {
  it('maps the pending review status', () => {
    expect(toPublicProfile(aDto({ status: 'pendingReview' })).status).toBe('pending_review');
  });

  it('keeps the other statuses', () => {
    expect(toPublicProfile(aDto({ status: 'draft' })).status).toBe('draft');
    expect(toPublicProfile(aDto({ status: 'published' })).status).toBe('published');
    expect(toPublicProfile(aDto({ status: 'rejected' })).status).toBe('rejected');
  });

  it('turns missing text fields into empty strings', () => {
    const profile = toPublicProfile(
      aDto({ city: null, address: null, description: null, whatsapp: null }),
    );

    expect(profile.city).toBe('');
    expect(profile.address).toBe('');
    expect(profile.description).toBe('');
    expect(profile.whatsapp).toBe('');
  });

  it('orders the photos by position', () => {
    const profile = toPublicProfile(
      aDto({
        photos: [aPhoto({ id: 'b', position: 1 }), aPhoto({ id: 'a', position: 0 })],
      }),
    );

    expect(profile.photos.map((photo) => photo.id)).toEqual(['a', 'b']);
  });

  it('omits the optional fields that are empty', () => {
    const body = toPublicProfileBody(
      aPublicProfile({ department: null, latitude: null, longitude: null }),
    );

    expect(body.department).toBeUndefined();
    expect(body.latitude).toBeUndefined();
    expect(body.longitude).toBeUndefined();
  });

  it('sends the editable fields only', () => {
    const body = toPublicProfileBody(aPublicProfile());

    expect(Object.keys(body).sort()).toEqual([
      'address',
      'city',
      'department',
      'description',
      'isListed',
      'latitude',
      'longitude',
      'sports',
      'whatsapp',
    ]);
  });
});
