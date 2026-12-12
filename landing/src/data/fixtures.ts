import type { CenterDetail, CenterPhoto, CenterSummary, CitySummary, OpeningHours } from '@/lib/types';

interface Palette {
  from: string;
  to: string;
}

const palettes: Palette[] = [
  { from: '#0057d7', to: '#00225f' },
  { from: '#1f8a70', to: '#0b3d36' },
  { from: '#e07a2f', to: '#7a2e0e' },
  { from: '#5b6cf0', to: '#1b1f6b' },
  { from: '#2aa4c8', to: '#0a3d57' },
  { from: '#c2415d', to: '#4a0f24' },
];

function courtSvg(palette: Palette, variant: number): string {
  const marks =
    variant % 3 === 0
      ? '<circle cx="400" cy="300" r="70"/><path d="M400 60v480M80 60h640v480H80zM80 190h110v220H80zM610 190h110v220H610z"/>'
      : variant % 3 === 1
        ? '<path d="M120 80h560v440H120zM400 80v440M120 300h560M240 80v440M560 80v440"/>'
        : '<circle cx="400" cy="300" r="120"/><path d="M60 300h680M60 60h680v480H60z"/>';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette.from}"/>` +
    `<stop offset="1" stop-color="${palette.to}"/></linearGradient></defs>` +
    `<rect width="800" height="600" fill="url(#g)"/>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="6">${marks}</g>` +
    `<circle cx="${620 - variant * 20}" cy="${140 + variant * 12}" r="26" fill="#fff" fill-opacity=".85"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function photosFor(index: number): CenterPhoto[] {
  return [0, 1, 2, 3].map((offset) => {
    const palette = palettes[(index + offset) % palettes.length] as Palette;
    const url = courtSvg(palette, index + offset);
    return { id: `fixture-${index}-${offset}`, position: offset, url400: url, url800: url, url1600: url };
  });
}

const weekdayHours: OpeningHours[] = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday,
  opensAt: '06:00:00',
  closesAt: '23:00:00',
}));
const weekendHours: OpeningHours[] = [6, 0].map((weekday) => ({
  weekday,
  opensAt: '07:00:00',
  closesAt: '22:00:00',
}));

interface FixtureSeed {
  slug: string;
  name: string;
  city: string;
  citySlug: string;
  address: string;
  sports: string[];
  description: string;
  courts: { name: string; category: string }[];
}

const seeds: FixtureSeed[] = [
  {
    slug: 'golazo-arena',
    name: 'Golazo Arena',
    city: 'Bogotá',
    citySlug: 'bogota',
    address: 'Calle 63 # 9-45, Chapinero',
    sports: ['Fútbol'],
    description:
      'Centro de microfútbol y fútbol 5 con césped sintético, iluminación led y cafetería. Datos de ejemplo.',
    courts: [
      { name: 'Cancha 1', category: 'Fútbol 5' },
      { name: 'Cancha 2', category: 'Fútbol 5' },
      { name: 'Cancha 3', category: 'Fútbol 7' },
    ],
  },
  {
    slug: 'padel-93',
    name: 'Pádel 93',
    city: 'Bogotá',
    citySlug: 'bogota',
    address: 'Carrera 15 # 93-20, Chicó',
    sports: ['Pádel', 'Tenis'],
    description: 'Canchas de pádel panorámicas con vestier y tienda de accesorios. Datos de ejemplo.',
    courts: [
      { name: 'Pista A', category: 'Pádel' },
      { name: 'Pista B', category: 'Pádel' },
    ],
  },
  {
    slug: 'canchas-el-poblado',
    name: 'Canchas El Poblado',
    city: 'Medellín',
    citySlug: 'medellin',
    address: 'Carrera 35 # 10-80, El Poblado',
    sports: ['Fútbol', 'Baloncesto'],
    description: 'Complejo deportivo con canchas sintéticas y una cancha múltiple techada. Datos de ejemplo.',
    courts: [
      { name: 'Sintética 1', category: 'Fútbol 5' },
      { name: 'Sintética 2', category: 'Fútbol 5' },
      { name: 'Múltiple techada', category: 'Baloncesto' },
    ],
  },
  {
    slug: 'complejo-laureles',
    name: 'Complejo Laureles',
    city: 'Medellín',
    citySlug: 'medellin',
    address: 'Circular 4 # 70-25, Laureles',
    sports: ['Pádel', 'Voleibol'],
    description: 'Pistas de pádel y cancha de voleibol playa en el corazón de Laureles. Datos de ejemplo.',
    courts: [
      { name: 'Pista 1', category: 'Pádel' },
      { name: 'Pista 2', category: 'Pádel' },
      { name: 'Arena', category: 'Voleibol playa' },
    ],
  },
  {
    slug: 'arena-san-fernando',
    name: 'Arena San Fernando',
    city: 'Cali',
    citySlug: 'cali',
    address: 'Avenida 9 Norte # 24-10, San Fernando',
    sports: ['Fútbol'],
    description: 'Tres canchas de fútbol 5 con graderías y parqueadero propio. Datos de ejemplo.',
    courts: [
      { name: 'Cancha Norte', category: 'Fútbol 5' },
      { name: 'Cancha Sur', category: 'Fútbol 5' },
      { name: 'Cancha Central', category: 'Fútbol 7' },
    ],
  },
  {
    slug: 'club-granada-padel',
    name: 'Club Granada Pádel',
    city: 'Cali',
    citySlug: 'cali',
    address: 'Calle 15 Norte # 8-50, Granada',
    sports: ['Pádel', 'Pickleball'],
    description: 'Club con pistas de pádel y pickleball, escuela para niños y zona de descanso. Datos de ejemplo.',
    courts: [
      { name: 'Pista Premium', category: 'Pádel' },
      { name: 'Pista Club', category: 'Pádel' },
      { name: 'Pickleball 1', category: 'Pickleball' },
    ],
  },
  {
    slug: 'cancha-barrio-abajo',
    name: 'Cancha Barrio Abajo',
    city: 'Barranquilla',
    citySlug: 'barranquilla',
    address: 'Carrera 46 # 38-12, Barrio Abajo',
    sports: ['Fútbol', 'Baloncesto'],
    description: 'Canchas de barrio renovadas, con iluminación nocturna y cobertura parcial. Datos de ejemplo.',
    courts: [
      { name: 'Cancha 1', category: 'Fútbol 5' },
      { name: 'Cancha 2', category: 'Baloncesto' },
    ],
  },
  {
    slug: 'complejo-riomar',
    name: 'Complejo Riomar',
    city: 'Barranquilla',
    citySlug: 'barranquilla',
    address: 'Calle 98 # 51B-30, Riomar',
    sports: ['Tenis', 'Pádel', 'Fútbol'],
    description: 'Complejo con canchas de tenis, pádel y fútbol 7 para torneos y clases. Datos de ejemplo.',
    courts: [
      { name: 'Tenis 1', category: 'Tenis' },
      { name: 'Pádel 1', category: 'Pádel' },
      { name: 'Fútbol 7', category: 'Fútbol 7' },
    ],
  },
];

export const fixtureCenters: CenterDetail[] = seeds.map((seed, index) => ({
  slug: seed.slug,
  name: seed.name,
  city: seed.city,
  citySlug: seed.citySlug,
  address: seed.address,
  sports: seed.sports,
  description: seed.description,
  latitude: null,
  longitude: null,
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${seed.address}, ${seed.city}`)}`,
  whatsapp: `57300000${String(index + 1).padStart(4, '0')}`,
  whatsappUrl: null,
  photos: photosFor(index),
  courts: seed.courts.map((court) => ({ ...court, pricePerHour: 0 })),
  hours: [...weekdayHours, ...weekendHours],
}));

export const fixtureCenterSummaries: CenterSummary[] = fixtureCenters.map((center) => {
  const cover = center.photos[0];
  return {
    slug: center.slug,
    name: center.name,
    city: center.city,
    citySlug: center.citySlug,
    address: center.address,
    sports: center.sports,
    priceFrom: null,
    courtCount: center.courts.length,
    cover: cover ? { url400: cover.url400, url800: cover.url800 } : null,
  };
});

export const fixtureCities: CitySummary[] = Array.from(
  fixtureCenterSummaries.reduce((map, center) => {
    const current = map.get(center.citySlug);
    map.set(center.citySlug, {
      city: center.city,
      citySlug: center.citySlug,
      centers: (current?.centers ?? 0) + 1,
    });
    return map;
  }, new Map<string, CitySummary>()).values(),
);
