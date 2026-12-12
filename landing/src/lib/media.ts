import type { CenterPhoto, CoverPhoto } from './types';

type PhotoUrls = CoverPhoto | Pick<CenterPhoto, 'url400' | 'url800' | 'url1600'>;

export function buildSrcset(photo: PhotoUrls): string | undefined {
  const entries: [string, number][] = [
    [photo.url400, 400],
    [photo.url800, 800],
  ];
  if ('url1600' in photo) {
    entries.push([photo.url1600, 1600]);
  }
  const unique = new Set(entries.map(([url]) => url));
  if (unique.size < 2) {
    return undefined;
  }
  return entries.map(([url, width]) => `${url} ${width}w`).join(', ');
}
