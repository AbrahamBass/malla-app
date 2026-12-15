import { findImageRejection, MAX_IMAGE_BYTES } from './find-image-rejection';
import { CENTER_OWNER, courtOwner } from './image-owner';

const JPEG = { type: 'image/jpeg', size: 1000 };

describe('findImageRejection', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts a %s image', (type) => {
    expect(findImageRejection({ type, size: 1000 }, CENTER_OWNER, 0)).toBeNull();
  });

  it.each(['image/gif', 'application/pdf', 'image/svg+xml', ''])(
    'rejects a %s file as invalid',
    (type) => {
      expect(findImageRejection({ type, size: 1000 }, CENTER_OWNER, 0)).toBe('IMAGE_INVALID');
    },
  );

  it('accepts an image of exactly 5 MB', () => {
    const image = { type: 'image/png', size: MAX_IMAGE_BYTES };

    expect(findImageRejection(image, CENTER_OWNER, 0)).toBeNull();
  });

  it('rejects an image over 5 MB', () => {
    const image = { type: 'image/png', size: MAX_IMAGE_BYTES + 1 };

    expect(findImageRejection(image, CENTER_OWNER, 0)).toBe('IMAGE_TOO_LARGE');
  });

  it('accepts the sixth photo of the center and rejects the seventh', () => {
    expect(findImageRejection(JPEG, CENTER_OWNER, 5)).toBeNull();
    expect(findImageRejection(JPEG, CENTER_OWNER, 6)).toBe('IMAGE_LIMIT');
  });

  it('accepts the fifth photo of a court and rejects the sixth', () => {
    expect(findImageRejection(JPEG, courtOwner('c1'), 4)).toBeNull();
    expect(findImageRejection(JPEG, courtOwner('c1'), 5)).toBe('IMAGE_LIMIT');
  });

  it('reports the limit before the type or the size', () => {
    const image = { type: 'application/pdf', size: MAX_IMAGE_BYTES + 1 };

    expect(findImageRejection(image, courtOwner('c1'), 5)).toBe('IMAGE_LIMIT');
  });

  it('reports the type before the size', () => {
    const image = { type: 'application/pdf', size: MAX_IMAGE_BYTES + 1 };

    expect(findImageRejection(image, CENTER_OWNER, 0)).toBe('IMAGE_INVALID');
  });
});
