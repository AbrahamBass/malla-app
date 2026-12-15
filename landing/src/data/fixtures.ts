import { directoryPageSize } from '@/lib/filters';
import { normalizeText } from '@/lib/text';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import type {
  CenterCourt,
  CenterDetail,
  CenterListResponse,
  CenterQuery,
  CenterSummary,
  FiltersResponse,
  OpeningHours,
  Photo,
  SlugEntry,
  SportRef,
  Weekday,
} from '@/lib/types';

/**
 * Fixture data used while the public API is not available (PUBLIC_FIXTURE_FALLBACK=true).
 * Shapes match .planning/quick/28-contract.md exactly.
 */
const sportLabels: Record<string, string> = {
  futbol: 'Fútbol',
  padel: 'Pádel',
  tenis: 'Tenis',
  baloncesto: 'Baloncesto',
  voleibol: 'Voleibol',
  pickleball: 'Pickleball',
};

const cities: Record<string, string> = { bogota: 'Bogotá', medellin: 'Medellín', cali: 'Cali' };

function picsum(seed: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
}

function photo(seed: string): Photo {
  return { url400: picsum(seed, 400, 300), url800: picsum(seed, 800, 600), url1600: picsum(seed, 1600, 1200) };
}

interface CourtSeed {
  name: string;
  sport: string;
  category: string;
  price: number;
  photos?: number;
}

interface CenterSeed {
  slug: string;
  name: string;
  citySlug: string;
  address: string;
  description: string;
  hours: 'early' | 'standard' | 'late' | 'allday';
  photos: number;
  courts: CourtSeed[];
  updatedAt: string;
}

const weekdays: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function buildHours(kind: CenterSeed['hours']): OpeningHours[] {
  const table: Record<CenterSeed['hours'], [string, string, string, string]> = {
    early: ['05:30', '22:00', '07:00', '20:00'],
    standard: ['06:00', '23:00', '07:00', '22:00'],
    late: ['09:00', '00:00', '08:00', '23:00'],
    allday: ['06:00', '22:00', '06:00', '22:00'],
  };
  const [weekOpen, weekClose, endOpen, endClose] = table[kind];
  return weekdays.map((weekday, index) => ({
    weekday,
    opensAt: index < 5 ? weekOpen : endOpen,
    closesAt: index < 5 ? weekClose : endClose,
  }));
}

const seeds: CenterSeed[] = [
  {
    slug: 'arena-chapinero',
    name: 'Arena Chapinero',
    citySlug: 'bogota',
    address: 'Carrera 13 # 58-40, Chapinero',
    description:
      'Centro deportivo en el corazón de Chapinero con canchas sintéticas de fútbol 5 y una cancha de baloncesto techada. Vestieres, cafetería y parqueadero para motos y bicicletas. Ideal para partidos entre amigos después del trabajo.',
    hours: 'standard',
    photos: 5,
    updatedAt: '2026-12-10T15:20:00Z',
    courts: [
      { name: 'Cancha 1', sport: 'futbol', category: 'Fútbol 5 sintética', price: 140000 },
      { name: 'Cancha 2', sport: 'futbol', category: 'Fútbol 5 sintética', price: 140000 },
      { name: 'Cancha 3', sport: 'baloncesto', category: 'Baloncesto techada', price: 90000 },
    ],
  },
  {
    slug: 'padel-club-usaquen',
    name: 'Pádel Club Usaquén',
    citySlug: 'bogota',
    address: 'Calle 119 # 6-25, Usaquén',
    description:
      'Cuatro canchas de pádel panorámicas con iluminación LED, tienda de palas y clases para todos los niveles. Reserva tu turno por WhatsApp y llega con tu grupo.',
    hours: 'early',
    photos: 4,
    updatedAt: '2026-12-09T11:00:00Z',
    courts: [
      { name: 'Pista Norte', sport: 'padel', category: 'Pádel panorámica', price: 120000 },
      { name: 'Pista Sur', sport: 'padel', category: 'Pádel panorámica', price: 120000 },
      { name: 'Pista Central', sport: 'padel', category: 'Pádel panorámica premium', price: 150000 },
      { name: 'Pista de entrenamiento', sport: 'padel', category: 'Pádel muro', price: 90000 },
    ],
  },
  {
    slug: 'la-bombonera-suba',
    name: 'La Bombonera Suba',
    citySlug: 'bogota',
    address: 'Avenida Suba # 124-30',
    description:
      'Complejo de fútbol con tres canchas sintéticas de última generación, tribuna pequeña y zona de asados. Organizamos torneos relámpago los fines de semana.',
    hours: 'late',
    photos: 6,
    updatedAt: '2026-12-08T19:45:00Z',
    courts: [
      { name: 'Bombonera A', sport: 'futbol', category: 'Fútbol 7 sintética', price: 180000 },
      { name: 'Bombonera B', sport: 'futbol', category: 'Fútbol 7 sintética', price: 180000 },
      { name: 'Cancha mini', sport: 'futbol', category: 'Fútbol 5 sintética', price: 120000 },
    ],
  },
  {
    slug: 'tenis-park-salitre',
    name: 'Tenis Park Salitre',
    citySlug: 'bogota',
    address: 'Calle 63 # 68-10, Salitre',
    description:
      'Tres canchas de tenis en polvo de ladrillo y una dura, con instructores certificados y alquiler de raquetas. Un lugar tranquilo con zona verde.',
    hours: 'standard',
    photos: 4,
    updatedAt: '2026-12-07T09:10:00Z',
    courts: [
      { name: 'Polvo 1', sport: 'tenis', category: 'Tenis polvo de ladrillo', price: 70000 },
      { name: 'Polvo 2', sport: 'tenis', category: 'Tenis polvo de ladrillo', price: 70000 },
      { name: 'Dura 1', sport: 'tenis', category: 'Tenis cancha dura', price: 60000 },
    ],
  },
  {
    slug: 'voley-sol-modelia',
    name: 'Voley Sol Modelia',
    citySlug: 'bogota',
    address: 'Carrera 75 # 24-50, Modelia',
    description:
      'Canchas de voleibol de arena y de piso, con ligas recreativas entre semana. También puedes jugar pickleball en nuestra cancha nueva.',
    hours: 'allday',
    photos: 4,
    updatedAt: '2026-12-05T17:00:00Z',
    courts: [
      { name: 'Arena 1', sport: 'voleibol', category: 'Voleibol de arena', price: 60000 },
      { name: 'Piso 1', sport: 'voleibol', category: 'Voleibol de piso', price: 50000 },
      { name: 'Pickle 1', sport: 'pickleball', category: 'Pickleball', price: 55000 },
    ],
  },
  {
    slug: 'golazo-poblado',
    name: 'Golazo El Poblado',
    citySlug: 'medellin',
    address: 'Carrera 43A # 14-20, El Poblado',
    description:
      'Canchas de fútbol 5 en el Poblado con cubierta contra la lluvia, bar y pantallas para ver los partidos. Perfecto para planes de grupo.',
    hours: 'late',
    photos: 5,
    updatedAt: '2026-12-11T12:30:00Z',
    courts: [
      { name: 'Cancha Roja', sport: 'futbol', category: 'Fútbol 5 techada', price: 150000 },
      { name: 'Cancha Azul', sport: 'futbol', category: 'Fútbol 5 techada', price: 150000 },
    ],
  },
  {
    slug: 'padel-laureles',
    name: 'Pádel Laureles',
    citySlug: 'medellin',
    address: 'Circular 4 # 70-12, Laureles',
    description:
      'Club de pádel en Laureles con tres canchas panorámicas, vestieres amplios y torneos mensuales por categorías. Alquiler de palas y pelotas.',
    hours: 'early',
    photos: 4,
    updatedAt: '2026-12-10T08:05:00Z',
    courts: [
      { name: 'Pista 1', sport: 'padel', category: 'Pádel panorámica', price: 110000 },
      { name: 'Pista 2', sport: 'padel', category: 'Pádel panorámica', price: 110000 },
      { name: 'Pista 3', sport: 'padel', category: 'Pádel panorámica', price: 110000 },
    ],
  },
  {
    slug: 'multideportivo-envigado',
    name: 'Multideportivo Envigado',
    citySlug: 'medellin',
    address: 'Calle 37 Sur # 43A-15, Envigado',
    description:
      'Un solo lugar para fútbol, baloncesto, voleibol y tenis. Zona de parqueo amplia, escuela de formación y cafetería.',
    hours: 'standard',
    photos: 6,
    updatedAt: '2026-12-06T14:00:00Z',
    courts: [
      { name: 'Fútbol 1', sport: 'futbol', category: 'Fútbol 8 sintética', price: 200000 },
      { name: 'Baloncesto 1', sport: 'baloncesto', category: 'Baloncesto cubierta', price: 80000 },
      { name: 'Voleibol 1', sport: 'voleibol', category: 'Voleibol de piso', price: 60000 },
      { name: 'Tenis 1', sport: 'tenis', category: 'Tenis cancha dura', price: 65000 },
    ],
  },
  {
    slug: 'tenis-club-belen',
    name: 'Tenis Club Belén',
    citySlug: 'medellin',
    address: 'Carrera 76 # 30-18, Belén',
    description: 'Dos canchas de tenis con iluminación nocturna y clases personalizadas. Ambiente familiar y precios justos.',
    hours: 'standard',
    photos: 4,
    updatedAt: '2026-12-04T10:40:00Z',
    courts: [
      { name: 'Cancha A', sport: 'tenis', category: 'Tenis cancha dura', price: 55000 },
      { name: 'Cancha B', sport: 'tenis', category: 'Tenis cancha dura', price: 55000 },
    ],
  },
  {
    slug: 'canchas-del-valle-granada',
    name: 'Canchas del Valle Granada',
    citySlug: 'cali',
    address: 'Avenida 9N # 15-40, Granada',
    description:
      'Canchas de fútbol 5 y 7 junto al río, con zona de comidas y estacionamiento vigilado. Los jueves hay liga empresarial.',
    hours: 'late',
    photos: 5,
    updatedAt: '2026-12-11T20:15:00Z',
    courts: [
      { name: 'Cancha 5', sport: 'futbol', category: 'Fútbol 5 sintética', price: 110000 },
      { name: 'Cancha 7', sport: 'futbol', category: 'Fútbol 7 sintética', price: 160000 },
      { name: 'Cancha mixta', sport: 'baloncesto', category: 'Baloncesto al aire libre', price: 70000 },
    ],
  },
  {
    slug: 'padel-point-ciudad-jardin',
    name: 'Pádel Point Ciudad Jardín',
    citySlug: 'cali',
    address: 'Calle 18 # 122-30, Ciudad Jardín',
    description:
      'Pistas de pádel cubiertas para jugar con calor o lluvia. Contamos con escuela para niños y adultos, y tienda con las mejores marcas.',
    hours: 'early',
    photos: 4,
    updatedAt: '2026-12-09T16:25:00Z',
    courts: [
      { name: 'Pista Cubierta 1', sport: 'padel', category: 'Pádel cubierta', price: 100000 },
      { name: 'Pista Cubierta 2', sport: 'padel', category: 'Pádel cubierta', price: 100000 },
      { name: 'Pista Abierta', sport: 'padel', category: 'Pádel panorámica', price: 85000 },
    ],
  },
  {
    slug: 'pickle-cali-pance',
    name: 'Pickle Cali Pance',
    citySlug: 'cali',
    address: 'Vía Pance Km 2, Pance',
    description:
      'El primer club de pickleball de Pance: cuatro canchas, alquiler de paletas y clínicas para principiantes los sábados.',
    hours: 'allday',
    photos: 4,
    updatedAt: '2026-12-03T13:50:00Z',
    courts: [
      { name: 'Pickle 1', sport: 'pickleball', category: 'Pickleball', price: 50000 },
      { name: 'Pickle 2', sport: 'pickleball', category: 'Pickleball', price: 50000 },
      { name: 'Pickle 3', sport: 'pickleball', category: 'Pickleball', price: 50000 },
      { name: 'Pickle 4', sport: 'pickleball', category: 'Pickleball competición', price: 65000 },
    ],
  },
  {
    slug: 'arena-sur-cali',
    name: 'Arena Sur Cali',
    citySlug: 'cali',
    address: 'Carrera 100 # 14-60, Sur',
    description:
      'Fútbol, voleibol de arena y baloncesto en un mismo complejo. Tarifas especiales para colegios y empresas.',
    hours: 'standard',
    photos: 5,
    updatedAt: '2026-12-02T18:00:00Z',
    courts: [
      { name: 'Fútbol 1', sport: 'futbol', category: 'Fútbol 5 sintética', price: 105000 },
      { name: 'Arena', sport: 'voleibol', category: 'Voleibol de arena', price: 55000 },
      { name: 'Baloncesto', sport: 'baloncesto', category: 'Baloncesto cubierta', price: 75000 },
    ],
  },
  {
    slug: 'club-de-tenis-versalles',
    name: 'Club de Tenis Versalles',
    citySlug: 'cali',
    address: 'Avenida 5N # 23-10, Versalles',
    description: 'Tres canchas de polvo de ladrillo en un barrio tradicional de Cali. Alquiler por hora y paquetes mensuales.',
    hours: 'standard',
    photos: 4,
    updatedAt: '2026-12-01T09:00:00Z',
    courts: [
      { name: 'Cancha 1', sport: 'tenis', category: 'Tenis polvo de ladrillo', price: 60000 },
      { name: 'Cancha 2', sport: 'tenis', category: 'Tenis polvo de ladrillo', price: 60000 },
    ],
  },
  {
    slug: 'balon-y-red-bello',
    name: 'Balón y Red Bello',
    citySlug: 'medellin',
    address: 'Calle 53 # 50-22, Bello',
    description:
      'Pádel, fútbol y voleibol bajo techo en Bello. Reserva el turno de la noche y juega con las canchas iluminadas.',
    hours: 'late',
    photos: 4,
    updatedAt: '2026-11-30T21:00:00Z',
    courts: [
      { name: 'Pista pádel', sport: 'padel', category: 'Pádel panorámica', price: 95000 },
      { name: 'Fútbol sala', sport: 'futbol', category: 'Fútbol sala', price: 90000 },
    ],
  },
];

function sportsOf(courts: CourtSeed[]): SportRef[] {
  const keys = [...new Set(courts.map((court) => court.sport))];
  return keys.map((key) => ({ key, label: sportLabels[key] ?? key }));
}

function buildDetail(seed: CenterSeed): CenterDetail {
  const city = cities[seed.citySlug] ?? seed.citySlug;
  const courts: CenterCourt[] = seed.courts.map((court, index) => ({
    name: court.name,
    category: court.category,
    pricePerHour: court.price,
    photos: Array.from({ length: court.photos ?? 1 + ((index + seed.courts.length) % 3) }, (_, i) =>
      photo(`${seed.slug}-c${index}-${i}`),
    ),
  }));
  const whatsapp = `57300${String(Math.abs(seed.slug.length * 1234567) % 10000000).padStart(7, '0')}`;
  return {
    slug: seed.slug,
    name: seed.name,
    city,
    citySlug: seed.citySlug,
    address: seed.address,
    description: seed.description,
    sports: sportsOf(seed.courts),
    whatsapp,
    whatsappUrl: buildWhatsAppUrl(whatsapp, `Hola, quiero reservar una cancha en ${seed.name}.`),
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${seed.address}, ${city}`)}`,
    photos: Array.from({ length: seed.photos }, (_, index) => photo(`${seed.slug}-${index}`)),
    courts,
    hours: buildHours(seed.hours),
  };
}

export const fixtureCenterDetails: CenterDetail[] = seeds.map(buildDetail);

function summarize(detail: CenterDetail): CenterSummary {
  const first = detail.photos[0];
  return {
    slug: detail.slug,
    name: detail.name,
    city: detail.city,
    citySlug: detail.citySlug,
    address: detail.address,
    sports: detail.sports,
    priceFrom: Math.min(...detail.courts.map((court) => court.pricePerHour)),
    courtCount: detail.courts.length,
    cover: first ? { url400: first.url400, url800: first.url800 } : null,
  };
}

export const fixtureSummaries: CenterSummary[] = fixtureCenterDetails.map(summarize);

export function queryFixtureCenters(query: CenterQuery): CenterListResponse {
  const pageSize = Math.min(24, Math.max(1, query.pageSize ?? directoryPageSize));
  const page = Math.max(1, query.page ?? 1);
  const text = query.q ? normalizeText(query.q) : '';
  const matches = fixtureSummaries.filter((center) => {
    if (query.city && center.citySlug !== query.city) return false;
    if (query.sport && !center.sports.some((sport) => sport.key === query.sport)) return false;
    if (text) {
      const haystack = normalizeText(
        `${center.name} ${center.city} ${center.address} ${center.sports.map((sport) => sport.label).join(' ')}`,
      );
      return haystack.includes(text);
    }
    return true;
  });
  return { items: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length };
}

export function findFixtureCenter(citySlug: string, slug: string): CenterDetail | null {
  return fixtureCenterDetails.find((center) => center.citySlug === citySlug && center.slug === slug) ?? null;
}

export function fixtureFilters(): FiltersResponse {
  const cityCounts = new Map<string, { city: string; centers: number }>();
  const sportCounts = new Map<string, { label: string; centers: number }>();
  for (const center of fixtureSummaries) {
    const city = cityCounts.get(center.citySlug) ?? { city: center.city, centers: 0 };
    city.centers += 1;
    cityCounts.set(center.citySlug, city);
    for (const sport of center.sports) {
      const entry = sportCounts.get(sport.key) ?? { label: sport.label, centers: 0 };
      entry.centers += 1;
      sportCounts.set(sport.key, entry);
    }
  }
  return {
    cities: [...cityCounts.entries()]
      .map(([citySlug, value]) => ({ city: value.city, citySlug, centers: value.centers }))
      .sort((a, b) => b.centers - a.centers || a.city.localeCompare(b.city, 'es')),
    sports: [...sportCounts.entries()]
      .map(([key, value]) => ({ key, label: value.label, centers: value.centers }))
      .sort((a, b) => b.centers - a.centers || a.label.localeCompare(b.label, 'es')),
  };
}

export function fixtureSlugs(): SlugEntry[] {
  return seeds.map((seed) => ({ citySlug: seed.citySlug, slug: seed.slug, updatedAt: seed.updatedAt }));
}
