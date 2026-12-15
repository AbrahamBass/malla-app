import { CENTER_OWNER, courtOwner } from '../domain/image-owner';
import { anImage } from '../testing/a-public-profile';
import { PublicProfileDto } from './public-profile-dto';
import {
  toImageOrderBody,
  toImageOwnerDto,
  toPublicProfile,
  toPublicProfileBody,
} from './public-profile-mapper';

function aDto(overrides: Partial<PublicProfileDto> = {}): PublicProfileDto {
  return {
    slug: 'club-malla',
    city: 'Medellín',
    address: 'Calle 10',
    description: 'Canchas sintéticas con parqueadero.',
    whatsapp: '573001234567',
    isPublished: true,
    hiddenByPlatform: false,
    publicUrl: 'https://malla.test/medellin/club-malla',
    canPublish: true,
    missing: [],
    centerPhotos: [],
    courts: [],
    ...overrides,
  };
}

describe('toPublicProfile', () => {
  it('keeps the values the API sent', () => {
    const profile = toPublicProfile(aDto());

    expect(profile).toMatchObject({
      slug: 'club-malla',
      city: 'Medellín',
      isPublished: true,
      publicUrl: 'https://malla.test/medellin/club-malla',
      canPublish: true,
    });
  });

  it('turns missing text fields into empty strings', () => {
    const profile = toPublicProfile(
      aDto({ city: null, address: null, description: null, whatsapp: null }),
    );

    expect([profile.city, profile.address, profile.description, profile.whatsapp]).toEqual([
      '',
      '',
      '',
      '',
    ]);
  });

  it('orders the center photos by position', () => {
    const profile = toPublicProfile(
      aDto({
        centerPhotos: [anImage({ id: 'b', position: 1 }), anImage({ id: 'a', position: 0 })],
      }),
    );

    expect(profile.centerPhotos.map((image) => image.id)).toEqual(['a', 'b']);
  });

  it('orders the photos of each court by position', () => {
    const profile = toPublicProfile(
      aDto({
        courts: [
          {
            courtId: 'c1',
            name: 'Cancha 1',
            category: 'Fútbol',
            showOnLanding: true,
            photos: [anImage({ id: 'y', position: 2 }), anImage({ id: 'x', position: 1 })],
          },
        ],
      }),
    );

    expect(profile.courts[0].photos.map((image) => image.id)).toEqual(['x', 'y']);
  });

  it('keeps the missing sentences', () => {
    const profile = toPublicProfile(aDto({ missing: ['Agrega una foto a la cancha Cancha 1.'] }));

    expect(profile.missing).toEqual(['Agrega una foto a la cancha Cancha 1.']);
  });
});

describe('toPublicProfileBody', () => {
  it('sends only the editable fields', () => {
    const body = toPublicProfileBody({
      city: 'Cali',
      address: 'Av 1',
      description: 'Una descripción larga de prueba.',
      whatsapp: '573001234567',
      isPublished: false,
    });

    expect(body).toEqual({
      city: 'Cali',
      address: 'Av 1',
      description: 'Una descripción larga de prueba.',
      whatsapp: '573001234567',
      isPublished: false,
    });
  });
});

describe('image owner bodies', () => {
  it('omits the owner id for the center', () => {
    expect(toImageOwnerDto(CENTER_OWNER)).toEqual({ ownerType: 'center' });
  });

  it('sends the court id for a court', () => {
    expect(toImageOwnerDto(courtOwner('c1'))).toEqual({ ownerType: 'court', ownerId: 'c1' });
  });

  it('adds the ids to the order body', () => {
    expect(toImageOrderBody(courtOwner('c1'), ['b', 'a'])).toEqual({
      ownerType: 'court',
      ownerId: 'c1',
      ids: ['b', 'a'],
    });
  });
});
