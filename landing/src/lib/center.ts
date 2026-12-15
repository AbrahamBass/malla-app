import { formatPrice, priceRange, buildOpeningHoursSpecification } from './format';
import { isMapsUrl, isWhatsAppUrl, truncate } from './text';
import { buildWhatsAppUrl } from './whatsapp';
import type { CenterDetail } from './types';

export function centerPath(center: Pick<CenterDetail, 'citySlug' | 'slug'>): string {
  return `/centros/${center.citySlug}/${center.slug}`;
}

/** The API gives a ready link; if it is missing or not a WhatsApp link we rebuild it from the number. */
export function safeWhatsAppUrl(center: Pick<CenterDetail, 'whatsapp' | 'whatsappUrl' | 'name'>): string {
  if (center.whatsappUrl && isWhatsAppUrl(center.whatsappUrl)) {
    return center.whatsappUrl;
  }
  return buildWhatsAppUrl(center.whatsapp, `Hola, quiero reservar una cancha en ${center.name}.`);
}

export function safeMapsUrl(center: Pick<CenterDetail, 'address' | 'city' | 'mapsUrl'>): string {
  if (center.mapsUrl && isMapsUrl(center.mapsUrl)) {
    return center.mapsUrl;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${center.address}, ${center.city}`)}`;
}

export function centerTitle(center: Pick<CenterDetail, 'name' | 'city'>): string {
  return `${center.name}, canchas en ${center.city}`;
}

export function centerDescription(center: CenterDetail): string {
  const sports = center.sports.map((sport) => sport.label).join(', ');
  const base = center.description ? truncate(center.description, 130) : `Canchas de ${sports} en ${center.city}.`;
  return truncate(`${base} Mira fotos, precios y horarios y reserva por WhatsApp.`, 200);
}

export function buildCenterJsonLd(center: CenterDetail, siteUrl: string): object[] {
  const url = `${siteUrl}${centerPath(center)}`;
  const range = priceRange(center.courts.map((court) => court.pricePerHour));
  const phone = center.whatsapp.replace(/\D/g, '');
  return [
    {
      '@context': 'https://schema.org',
      '@type': ['SportsActivityLocation', 'LocalBusiness'],
      '@id': `${url}#centro`,
      name: center.name,
      url,
      description: center.description || undefined,
      image: center.photos.slice(0, 6).map((photo) => photo.url1600),
      address: {
        '@type': 'PostalAddress',
        streetAddress: center.address,
        addressLocality: center.city,
        addressCountry: 'CO',
      },
      telephone: phone ? `+${phone}` : undefined,
      hasMap: safeMapsUrl(center),
      openingHoursSpecification: buildOpeningHoursSpecification(center.hours),
      priceRange: range
        ? range.min === range.max
          ? `${formatPrice(range.min)} COP/h`
          : `${formatPrice(range.min)} - ${formatPrice(range.max)} COP/h`
        : undefined,
      amenityFeature: center.sports.map((sport) => ({ '@type': 'LocationFeatureSpecification', name: sport.label, value: true })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Centros', item: `${siteUrl}/centros` },
        { '@type': 'ListItem', position: 2, name: center.city, item: `${siteUrl}/centros?city=${center.citySlug}` },
        { '@type': 'ListItem', position: 3, name: center.name, item: url },
      ],
    },
  ];
}
