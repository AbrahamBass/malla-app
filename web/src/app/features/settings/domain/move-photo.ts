import { ProfilePhoto } from './public-profile';

export type PhotoDirection = 'earlier' | 'later';

const OFFSETS: Readonly<Record<PhotoDirection, number>> = { earlier: -1, later: 1 };

export function movePhoto(
  photos: readonly ProfilePhoto[],
  id: string,
  direction: PhotoDirection,
): readonly ProfilePhoto[] {
  const from = photos.findIndex((photo) => photo.id === id);
  const to = from + OFFSETS[direction];
  if (from < 0 || to < 0 || to >= photos.length) {
    return photos;
  }
  const reordered = [...photos];
  [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
  return reordered.map((photo, index) => ({ ...photo, position: photos[index].position }));
}
