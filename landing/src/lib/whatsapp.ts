import type { CenterDetail } from './types';

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function centerReservationMessage(centerName: string): string {
  return `Hola, quiero reservar una cancha en ${centerName}`;
}

export function centerWhatsAppUrl(center: Pick<CenterDetail, 'name' | 'whatsapp' | 'whatsappUrl'>): string {
  const message = centerReservationMessage(center.name);
  if (center.whatsappUrl) {
    try {
      const url = new URL(center.whatsappUrl);
      if (!url.searchParams.has('text')) {
        url.searchParams.set('text', message);
      }
      return url.toString();
    } catch {
      return buildWhatsAppUrl(center.whatsapp, message);
    }
  }
  return buildWhatsAppUrl(center.whatsapp, message);
}

export function centerMapsUrl(
  center: Pick<CenterDetail, 'name' | 'address' | 'city' | 'latitude' | 'longitude' | 'mapsUrl'>,
): string {
  if (center.mapsUrl) {
    return center.mapsUrl;
  }
  const query =
    center.latitude !== null && center.longitude !== null
      ? `${center.latitude},${center.longitude}`
      : `${center.name}, ${center.address}, ${center.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
