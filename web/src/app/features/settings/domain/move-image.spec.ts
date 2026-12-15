import { anImage } from '../testing/a-public-profile';
import { moveImage } from './move-image';

describe('moveImage', () => {
  const images = [
    anImage({ id: 'a', position: 0 }),
    anImage({ id: 'b', position: 1 }),
    anImage({ id: 'c', position: 2 }),
  ];

  it('moves an image one place earlier', () => {
    const moved = moveImage(images, 'b', 'earlier');

    expect(moved.map((image) => image.id)).toEqual(['b', 'a', 'c']);
  });

  it('moves an image one place later', () => {
    const moved = moveImage(images, 'b', 'later');

    expect(moved.map((image) => image.id)).toEqual(['a', 'c', 'b']);
  });

  it('keeps the positions of the slots', () => {
    const moved = moveImage(images, 'c', 'earlier');

    expect(moved.map((image) => image.position)).toEqual([0, 1, 2]);
  });

  it('does not move the cover earlier', () => {
    expect(moveImage(images, 'a', 'earlier')).toBe(images);
  });

  it('does not move the last image later', () => {
    expect(moveImage(images, 'c', 'later')).toBe(images);
  });

  it('ignores an unknown image', () => {
    expect(moveImage(images, 'zzz', 'later')).toBe(images);
  });

  it('does not change the original list', () => {
    moveImage(images, 'b', 'earlier');

    expect(images.map((image) => image.id)).toEqual(['a', 'b', 'c']);
  });
});
