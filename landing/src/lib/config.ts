const env = import.meta.env;

export const siteUrl = (env.PUBLIC_SITE_URL ?? 'https://malla.example').replace(/\/+$/, '');
export const whatsappNumber = (env.PUBLIC_WHATSAPP_NUMBER ?? '573000000000').replace(/\D/g, '');

export const socialLinks = [
  { id: 'instagram', label: 'Instagram', url: env.PUBLIC_INSTAGRAM_URL ?? '' },
  { id: 'facebook', label: 'Facebook', url: env.PUBLIC_FACEBOOK_URL ?? '' },
  { id: 'linkedin', label: 'LinkedIn', url: env.PUBLIC_LINKEDIN_URL ?? '' },
] as const;

export const salesMessage = 'Hola, quiero conocer Malla para mi centro deportivo.';
