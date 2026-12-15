import { ProfileImage } from './public-profile';

export type ImageDirection = 'earlier' | 'later';

const OFFSETS: Readonly<Record<ImageDirection, number>> = { earlier: -1, later: 1 };

export function moveImage(
  images: readonly ProfileImage[],
  id: string,
  direction: ImageDirection,
): readonly ProfileImage[] {
  const from = images.findIndex((image) => image.id === id);
  const to = from + OFFSETS[direction];
  if (from < 0 || to < 0 || to >= images.length) {
    return images;
  }
  const reordered = [...images];
  [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
  return reordered.map((image, index) => ({ ...image, position: images[index].position }));
}
