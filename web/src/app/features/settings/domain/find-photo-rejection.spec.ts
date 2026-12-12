import { findPhotoRejection, MAX_PHOTO_BYTES } from './find-photo-rejection';

describe('findPhotoRejection', () => {
  it('accepts a small jpeg', () => {
    expect(findPhotoRejection({ type: 'image/jpeg', size: 1000 }, 0)).toBeNull();
  });

  it('accepts png and webp', () => {
    expect(findPhotoRejection({ type: 'image/png', size: 1000 }, 0)).toBeNull();
    expect(findPhotoRejection({ type: 'image/webp', size: 1000 }, 0)).toBeNull();
  });

  it('accepts a photo of exactly 5 MB', () => {
    expect(findPhotoRejection({ type: 'image/jpeg', size: MAX_PHOTO_BYTES }, 0)).toBeNull();
  });

  it('rejects a photo above 5 MB', () => {
    expect(findPhotoRejection({ type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 }, 0)).toBe(
      'PHOTO_TOO_LARGE',
    );
  });

  it('rejects a gif', () => {
    expect(findPhotoRejection({ type: 'image/gif', size: 1000 }, 0)).toBe('INVALID_IMAGE');
  });

  it('rejects a pdf', () => {
    expect(findPhotoRejection({ type: 'application/pdf', size: 1000 }, 0)).toBe('INVALID_IMAGE');
  });

  it('accepts the eighth photo', () => {
    expect(findPhotoRejection({ type: 'image/jpeg', size: 1000 }, 7)).toBeNull();
  });

  it('rejects the ninth photo', () => {
    expect(findPhotoRejection({ type: 'image/jpeg', size: 1000 }, 8)).toBe('PHOTO_LIMIT');
  });
});
