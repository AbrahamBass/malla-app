const env = import.meta.env;

export const siteUrl = (env.PUBLIC_SITE_URL ?? 'https://malla.example').replace(/\/+$/, '');
export const apiUrl = (env.PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
export const fixtureFallback = env.PUBLIC_FIXTURE_FALLBACK === 'true';
export const fixtureDelayMs = Number.parseInt(env.PUBLIC_FIXTURE_DELAY_MS ?? '400', 10) || 0;
export const whatsappNumber = (env.PUBLIC_WHATSAPP_NUMBER ?? '573000000000').replace(/\D/g, '');

export const socialLinks = [
  { id: 'instagram', label: 'Instagram', url: env.PUBLIC_INSTAGRAM_URL ?? '' },
  { id: 'facebook', label: 'Facebook', url: env.PUBLIC_FACEBOOK_URL ?? '' },
  { id: 'linkedin', label: 'LinkedIn', url: env.PUBLIC_LINKEDIN_URL ?? '' },
] as const;

export const salesMessage = 'Hola, quiero conocer Malla para mi centro deportivo.';
