import { CourtListing, ProfileImage, PublicProfile } from '../domain/public-profile';

export function anImage(overrides: Partial<ProfileImage> = {}): ProfileImage {
  const id = overrides.id ?? 'image-1';
  return {
    id,
    position: 0,
    url400: `https://cdn.test/${id}-400.webp`,
    url800: `https://cdn.test/${id}-800.webp`,
    url1600: `https://cdn.test/${id}-1600.webp`,
    ...overrides,
  };
}

export function aCourtListing(overrides: Partial<CourtListing> = {}): CourtListing {
  return {
    courtId: 'c1',
    name: 'Cancha 1',
    category: 'Fútbol',
    showOnLanding: false,
    photos: [],
    ...overrides,
  };
}

export function aPublicProfile(overrides: Partial<PublicProfile> = {}): PublicProfile {
  return {
    slug: 'club-malla',
    city: 'Medellín',
    address: 'Calle 10 # 20-30',
    description: 'Canchas sintéticas con parqueadero y cafetería.',
    whatsapp: '573001234567',
    isPublished: false,
    hiddenByPlatform: false,
    publicUrl: null,
    canPublish: true,
    missing: [],
    centerPhotos: [anImage({ id: 'center-1' })],
    courts: [
      aCourtListing({
        showOnLanding: true,
        photos: [anImage({ id: 'court-1-a' })],
      }),
    ],
    ...overrides,
  };
}

export function anEmptyPublicProfile(overrides: Partial<PublicProfile> = {}): PublicProfile {
  return aPublicProfile({
    city: '',
    address: '',
    description: '',
    whatsapp: '',
    canPublish: false,
    missing: [
      'Escribe la ciudad de tu centro.',
      'Agrega al menos una foto del centro.',
      'Agrega una foto a la cancha Cancha 1.',
    ],
    centerPhotos: [],
    courts: [aCourtListing()],
    ...overrides,
  });
}
