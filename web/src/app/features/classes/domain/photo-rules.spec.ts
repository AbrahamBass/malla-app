import { findPhotoRejection, MAX_PHOTO_BYTES } from './photo-rules';

describe('findPhotoRejection', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s', (type) => {
    expect(findPhotoRejection({ type, size: 1000 })).toBeNull();
  });

  it.each(['image/gif', 'application/pdf', ''])('rejects the type "%s"', (type) => {
    expect(findPhotoRejection({ type, size: 1000 })).toBe('IMAGE_INVALID');
  });

  it('accepts a file of exactly 5 MB', () => {
    expect(findPhotoRejection({ type: 'image/png', size: MAX_PHOTO_BYTES })).toBeNull();
  });

  it('rejects a file above 5 MB', () => {
    expect(findPhotoRejection({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe(
      'IMAGE_TOO_LARGE',
    );
  });

  it('reports the type before the size', () => {
    expect(findPhotoRejection({ type: 'image/gif', size: MAX_PHOTO_BYTES + 1 })).toBe(
      'IMAGE_INVALID',
    );
  });
});
