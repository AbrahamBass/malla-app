import { aPhoto } from '../testing/a-public-profile';
import { movePhoto } from './move-photo';

describe('movePhoto', () => {
  const photos = [
    aPhoto({ id: 'a', position: 0 }),
    aPhoto({ id: 'b', position: 1 }),
    aPhoto({ id: 'c', position: 2 }),
  ];

  const ids = (list: readonly { id: string }[]) => list.map((photo) => photo.id);

  it('moves a photo earlier', () => {
    expect(ids(movePhoto(photos, 'b', 'earlier'))).toEqual(['b', 'a', 'c']);
  });

  it('moves a photo later', () => {
    expect(ids(movePhoto(photos, 'b', 'later'))).toEqual(['a', 'c', 'b']);
  });

  it('keeps positions consecutive after a move', () => {
    const moved = movePhoto(photos, 'c', 'earlier');

    expect(moved.map((photo) => photo.position)).toEqual([0, 1, 2]);
  });

  it('does not move the cover earlier', () => {
    expect(ids(movePhoto(photos, 'a', 'earlier'))).toEqual(['a', 'b', 'c']);
  });

  it('does not move the last photo later', () => {
    expect(ids(movePhoto(photos, 'c', 'later'))).toEqual(['a', 'b', 'c']);
  });

  it('ignores an unknown photo', () => {
    expect(ids(movePhoto(photos, 'zzz', 'later'))).toEqual(['a', 'b', 'c']);
  });

  it('does not change the original list', () => {
    movePhoto(photos, 'b', 'earlier');

    expect(ids(photos)).toEqual(['a', 'b', 'c']);
  });
});
