import { ProfilePhoto, PublicProfile } from '../domain/public-profile';

export function aPhoto(overrides: Partial<ProfilePhoto> = {}): ProfilePhoto {
  const id = overrides.id ?? 'photo-1';
  return {
    id,
    position: 0,
    url400: `https://cdn.test/${id}-400.webp`,
    url800: `https://cdn.test/${id}-800.webp`,
    url1600: `https://cdn.test/${id}-1600.webp`,
    ...overrides,
  };
}

export function aPublicProfile(overrides: Partial<PublicProfile> = {}): PublicProfile {
  return {
    slug: 'club-malla',
    city: 'Medellín',
    department: 'Antioquia',
    address: 'Calle 10 # 20-30',
    latitude: 6.2442,
    longitude: -75.5812,
    description: 'Canchas sintéticas con parqueadero.',
    sports: ['Fútbol 5'],
    whatsapp: '3001234567',
    isListed: true,
    status: 'draft',
    rejectionReason: null,
    photos: [aPhoto()],
    publicUrl: null,
    canSubmit: true,
    missing: [],
    ...overrides,
  };
}

export function anEmptyPublicProfile(overrides: Partial<PublicProfile> = {}): PublicProfile {
  return aPublicProfile({
    city: '',
    department: null,
    address: '',
    latitude: null,
    longitude: null,
    description: '',
    sports: [],
    whatsapp: '',
    isListed: false,
    photos: [],
    canSubmit: false,
    missing: ['city', 'address', 'description', 'whatsapp', 'sport', 'photo'],
    ...overrides,
  });
}
