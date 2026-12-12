const env = import.meta.env;

export const siteUrl = (env.PUBLIC_SITE_URL ?? 'https://malla.example').replace(/\/+$/, '');
export const apiUrl = (env.PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
export const whatsappNumber = (env.PUBLIC_WHATSAPP_NUMBER ?? '573000000000').replace(/\D/g, '');
export const fixtureFallback = env.PUBLIC_FIXTURE_FALLBACK !== 'false';

export const socialLinks = [
  { id: 'instagram', label: 'Instagram', url: env.PUBLIC_INSTAGRAM_URL ?? '' },
  { id: 'facebook', label: 'Facebook', url: env.PUBLIC_FACEBOOK_URL ?? '' },
  { id: 'linkedin', label: 'LinkedIn', url: env.PUBLIC_LINKEDIN_URL ?? '' },
] as const;

export const sportOptions = ['Fútbol', 'Pádel', 'Tenis', 'Baloncesto', 'Voleibol', 'Pickleball'] as const;

export const salesMessage = 'Hola, quiero conocer Malla para mi centro deportivo.';
export const directoryPageSize = 12;
export const directoryCacheControl = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
