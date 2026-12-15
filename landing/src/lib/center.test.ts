import { describe, expect, it } from 'vitest';
import { findFixtureCenter } from '@/data/fixtures';
import { buildCenterJsonLd, centerDescription, centerPath, centerTitle, safeMapsUrl, safeWhatsAppUrl } from './center';
import { wrapIndex } from './lightbox';
import { buildSitemapXml } from './sitemap';

const center = findFixtureCenter('bogota', 'padel-club-usaquen')!;

describe('center helpers', () => {
  it('builds paths, titles and descriptions', () => {
    expect(centerPath(center)).toBe('/centros/bogota/padel-club-usaquen');
    expect(centerTitle(center)).toBe('Pádel Club Usaquén, canchas en Bogotá');
    expect(centerDescription(center).length).toBeLessThanOrEqual(200);
    expect(centerDescription({ ...center, description: '' })).toContain('Canchas de Pádel en Bogotá');
  });

  it('keeps API links when safe and rebuilds them otherwise', () => {
    expect(safeWhatsAppUrl(center)).toBe(center.whatsappUrl);
    const rebuilt = safeWhatsAppUrl({ ...center, whatsappUrl: 'javascript:alert(1)' });
    expect(rebuilt.startsWith(`https://wa.me/${center.whatsapp}?text=`)).toBe(true);
    expect(safeMapsUrl({ ...center, mapsUrl: 'https://evil.example' })).toContain('https://www.google.com/maps/search/');
  });

  it('builds JSON-LD for the center and its breadcrumb', () => {
    const [place, crumbs] = buildCenterJsonLd(center, 'https://malla.example') as [Record<string, any>, Record<string, any>];
    expect(place['@type']).toEqual(['SportsActivityLocation', 'LocalBusiness']);
    expect(place.url).toBe('https://malla.example/centros/bogota/padel-club-usaquen');
    expect(place.address.addressLocality).toBe('Bogotá');
    expect(place.openingHoursSpecification).toHaveLength(7);
    expect(place.priceRange).toBe('$90.000 - $150.000 COP/h');
    expect(place.telephone).toMatch(/^\+57/);
    expect(crumbs.itemListElement).toHaveLength(3);
  });
});

describe('sitemap', () => {
  it('lists centers with lastmod and escapes xml', () => {
    const xml = buildSitemapXml('https://malla.example', [
      { citySlug: 'bogota', slug: 'a-b', updatedAt: '2026-12-10T15:20:00Z' },
      { citySlug: 'cali', slug: 'x&y', updatedAt: 'not a date' },
    ]);
    expect(xml).toContain('<loc>https://malla.example/centros/bogota/a-b</loc><lastmod>2026-12-10T15:20:00.000Z</lastmod>');
    expect(xml).toContain('x%26y');
    expect(xml).not.toContain('x&y');
    expect(xml.match(/<lastmod>/g)).toHaveLength(1);
    expect(buildSitemapXml('https://malla.example', [])).toContain('<urlset');
  });
});

describe('lightbox index', () => {
  it('wraps in both directions', () => {
    expect(wrapIndex(4, 4)).toBe(0);
    expect(wrapIndex(-1, 4)).toBe(3);
    expect(wrapIndex(1, 0)).toBe(0);
  });
});
