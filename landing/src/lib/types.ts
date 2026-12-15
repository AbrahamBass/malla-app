export interface SportRef {
  key: string;
  label: string;
}

export interface CoverPhoto {
  url400: string;
  url800: string;
}

export interface Photo {
  url400: string;
  url800: string;
  url1600: string;
}

export interface CenterSummary {
  slug: string;
  name: string;
  city: string;
  citySlug: string;
  address: string;
  sports: SportRef[];
  priceFrom: number | null;
  courtCount: number;
  cover: CoverPhoto | null;
}

export interface CenterListResponse {
  items: CenterSummary[];
  total: number;
}

export interface CenterCourt {
  name: string;
  category: string;
  pricePerHour: number;
  photos: Photo[];
}

export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface OpeningHours {
  weekday: Weekday;
  opensAt: string;
  closesAt: string;
}

export interface CenterDetail {
  slug: string;
  name: string;
  city: string;
  citySlug: string;
  address: string;
  description: string;
  sports: SportRef[];
  whatsapp: string;
  whatsappUrl: string;
  mapsUrl: string;
  photos: Photo[];
  courts: CenterCourt[];
  hours: OpeningHours[];
}

export interface CityFilter {
  city: string;
  citySlug: string;
  centers: number;
}

export interface SportFilter {
  key: string;
  label: string;
  centers: number;
}

export interface FiltersResponse {
  cities: CityFilter[];
  sports: SportFilter[];
}

export interface SlugEntry {
  citySlug: string;
  slug: string;
  updatedAt: string;
}

export interface CenterQuery {
  city?: string | undefined;
  sport?: string | undefined;
  q?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export type ApiErrorKind = 'not_found' | 'rate_limited' | 'bad_request' | 'unavailable' | 'invalid';

export interface ApiError {
  kind: ApiErrorKind;
  status: number | null;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };
