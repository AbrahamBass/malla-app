export function escapeJsonForHtml(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** Lowercase, accent-free text used for search and type-ahead comparisons. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(value: string): boolean {
  return value.length > 0 && value.length <= 80 && slugPattern.test(value);
}

/** "cancha-del-sur" becomes "Cancha del sur". Only used for placeholders before data arrives. */
export function humanizeSlug(slug: string): string {
  const text = slug.replace(/-+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function parsePositiveInt(value: string | null | undefined, fallback: number): number {
  if (!value || !/^\d{1,6}$/.test(value)) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return parsed >= 1 ? parsed : fallback;
}

export function truncate(value: string, max: number): string {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function pluralize(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

const whatsappHosts = new Set(['wa.me', 'api.whatsapp.com', 'www.whatsapp.com']);

function hostOf(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Accepts only https links to WhatsApp; anything else makes the caller rebuild the link itself. */
export function isWhatsAppUrl(value: string): boolean {
  const host = hostOf(value);
  return host !== null && whatsappHosts.has(host);
}

/** Accepts only https links to Google Maps. */
export function isMapsUrl(value: string): boolean {
  const host = hostOf(value);
  return host !== null && (host === 'maps.app.goo.gl' || host === 'goo.gl' || /(^|\.)google\.[a-z.]+$/.test(host));
}
