import type { CoverPhoto, Photo } from './types';

export function buildSrcset(photo: CoverPhoto | Photo): string {
  const entries: [string, number][] = [
    [photo.url400, 400],
    [photo.url800, 800],
  ];
  if ('url1600' in photo) {
    entries.push([photo.url1600, 1600]);
  }
  return entries.map(([url, width]) => `${url} ${width}w`).join(', ');
}
