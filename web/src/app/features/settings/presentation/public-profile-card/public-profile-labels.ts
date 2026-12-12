import { MissingRequirement, PublicProfileStatus } from '../../domain/public-profile';

export const STATUS_LABELS: Readonly<Record<PublicProfileStatus, string>> = {
  draft: 'Borrador',
  pending_review: 'En revisión',
  published: 'Publicado',
  rejected: 'Rechazado',
};

export const STATUS_COLORS: Readonly<Record<PublicProfileStatus, string>> = {
  draft: 'default',
  pending_review: 'gold',
  published: 'green',
  rejected: 'red',
};

export const MISSING_LABELS: Readonly<Record<MissingRequirement, string>> = {
  city: 'Ciudad',
  address: 'Dirección',
  description: 'Descripción',
  whatsapp: 'WhatsApp',
  sport: 'Al menos un deporte',
  photo: 'Al menos una foto',
};

export const SPORT_SUGGESTIONS: readonly string[] = [
  'Fútbol',
  'Fútbol 5',
  'Fútbol 7',
  'Fútbol 11',
  'Pádel',
  'Tenis',
  'Baloncesto',
  'Voleibol',
];
