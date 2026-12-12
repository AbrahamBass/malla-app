export interface CitySummary {
  city: string;
  citySlug: string;
  centers: number;
}

export interface CoverPhoto {
  url400: string;
  url800: string;
}

export interface CenterSummary {
  slug: string;
  name: string;
  city: string;
  citySlug: string;
  address: string;
  sports: string[];
  priceFrom: number | null;
  courtCount: number;
  cover: CoverPhoto | null;
}

export interface CenterListResponse {
  items: CenterSummary[];
  total: number;
}

export interface CenterPhoto {
  id?: string;
  position?: number;
  url400: string;
  url800: string;
  url1600: string;
}

export interface CenterCourt {
  name: string;
  category: string;
  pricePerHour: number;
}

export interface OpeningHours {
  weekday: number | string;
  opensAt: string;
  closesAt: string;
}

export interface CenterDetail {
  slug: string;
  name: string;
  city: string;
  citySlug: string;
  address: string;
  sports: string[];
  description: string;
  latitude: number | null;
  longitude: number | null;
  mapsUrl: string | null;
  whatsapp: string;
  whatsappUrl: string | null;
  photos: CenterPhoto[];
  courts: CenterCourt[];
  hours: OpeningHours[];
}

export interface CenterQuery {
  city?: string | undefined;
  sport?: string | undefined;
  q?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export type DataSource = 'api' | 'fixtures' | 'unavailable';

export interface ApiResult<T> {
  data: T;
  source: DataSource;
}
