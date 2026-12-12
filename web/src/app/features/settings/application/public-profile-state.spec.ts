import { TestBed } from '@angular/core/testing';
import { MAX_PHOTO_BYTES } from '../domain/find-photo-rejection';
import { PublicProfile } from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { aPhoto, aPublicProfile, anEmptyPublicProfile } from '../testing/a-public-profile';
import { FakePublicProfileRepository } from '../testing/fake-public-profile-repository';
import { PublicProfileState } from './public-profile-state';

function aFile(type = 'image/jpeg', size = 1000): File {
  return new File([new Uint8Array(size)], 'cancha', { type });
}

describe('PublicProfileState', () => {
  let repository: FakePublicProfileRepository;
  let state: PublicProfileState;

  function create(initial: PublicProfile = anEmptyPublicProfile()): void {
    repository = new FakePublicProfileRepository(initial);
    TestBed.configureTestingModule({
      providers: [PublicProfileState, { provide: PublicProfileRepository, useValue: repository }],
    });
    state = TestBed.inject(PublicProfileState);
  }

  const draft = () => aPublicProfile({ city: 'Bogotá' });

  it('is not loading before the first load', () => {
    create();

    expect(state.isLoading()).toBe(false);
    expect(state.profile()).toBeNull();
  });

  it('is loading until the profile resolves', async () => {
    create();

    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the loaded profile', async () => {
    create(aPublicProfile({ city: 'Cali' }));

    await state.load();

    expect(state.profile()?.city).toBe('Cali');
  });

  it('reports an unknown failure when the API is down', async () => {
    create();
    repository.isDown = true;

    const isLoaded = await state.load();

    expect(isLoaded).toBe(false);
    expect(state.failure()).toBe('UNKNOWN');
  });

  it('keeps the saved profile', async () => {
    create();
    await state.load();

    const isSaved = await state.save(draft());

    expect(isSaved).toBe(true);
    expect(state.profile()?.city).toBe('Bogotá');
  });

  it('reports the rejection code when saving is refused', async () => {
    create();
    await state.load();
    repository.rejection = 'INVALID_WHATSAPP';

    const isSaved = await state.save(draft());

    expect(isSaved).toBe(false);
    expect(state.failure()).toBe('INVALID_WHATSAPP');
  });

  it('cannot request review while something is missing', async () => {
    create();

    await state.load();

    expect(state.canRequestReview()).toBe(false);
  });

  it('can request review once the profile is complete', async () => {
    create(aPublicProfile());

    await state.load();

    expect(state.canRequestReview()).toBe(true);
  });

  it('moves the profile to review when submitted', async () => {
    create(aPublicProfile());
    await state.load();

    const isSubmitted = await state.submit();

    expect(isSubmitted).toBe(true);
    expect(state.profile()?.status).toBe('pending_review');
    expect(state.canRequestReview()).toBe(false);
  });

  it('reports PROFILE_INCOMPLETE when submitting an incomplete profile', async () => {
    create(anEmptyPublicProfile());
    await state.load();

    const isSubmitted = await state.submit();

    expect(isSubmitted).toBe(false);
    expect(state.failure()).toBe('PROFILE_INCOMPLETE');
  });

  it('adds an uploaded photo and refreshes the requirements', async () => {
    create(anEmptyPublicProfile());
    await state.load();

    const isUploaded = await state.uploadPhoto(aFile());

    expect(isUploaded).toBe(true);
    expect(state.photos()).toHaveLength(1);
    expect(state.profile()?.missing).not.toContain('photo');
  });

  it('is uploading until the photo is stored', async () => {
    create(anEmptyPublicProfile());
    await state.load();

    const upload = state.uploadPhoto(aFile());

    expect(state.isUploading()).toBe(true);
    await upload;
    expect(state.isUploading()).toBe(false);
  });

  it('refuses a file that is not an image without calling the API', async () => {
    create(anEmptyPublicProfile());
    await state.load();

    const isUploaded = await state.uploadPhoto(aFile('application/pdf'));

    expect(isUploaded).toBe(false);
    expect(state.failure()).toBe('INVALID_IMAGE');
    expect(repository.uploads).toHaveLength(0);
  });

  it('refuses a photo above 5 MB without calling the API', async () => {
    create(anEmptyPublicProfile());
    await state.load();

    const isUploaded = await state.uploadPhoto(aFile('image/png', MAX_PHOTO_BYTES + 1));

    expect(isUploaded).toBe(false);
    expect(state.failure()).toBe('PHOTO_TOO_LARGE');
    expect(repository.uploads).toHaveLength(0);
  });

  it('refuses a ninth photo without calling the API', async () => {
    const photos = Array.from({ length: 8 }, (_, index) =>
      aPhoto({ id: `p${index}`, position: index }),
    );
    create(aPublicProfile({ photos }));
    await state.load();

    const isUploaded = await state.uploadPhoto(aFile());

    expect(isUploaded).toBe(false);
    expect(state.failure()).toBe('PHOTO_LIMIT');
    expect(repository.uploads).toHaveLength(0);
  });

  it('counts the uploads in flight against the photo limit', async () => {
    const photos = Array.from({ length: 7 }, (_, index) =>
      aPhoto({ id: `p${index}`, position: index }),
    );
    create(aPublicProfile({ photos }));
    await state.load();

    const first = state.uploadPhoto(aFile());
    const second = state.uploadPhoto(aFile());

    expect(await first).toBe(true);
    expect(await second).toBe(false);
    expect(state.failure()).toBe('PHOTO_LIMIT');
  });

  it('reports the rejection code when the API refuses the photo', async () => {
    create(anEmptyPublicProfile());
    await state.load();
    repository.rejection = 'INVALID_IMAGE';

    const isUploaded = await state.uploadPhoto(aFile());

    expect(isUploaded).toBe(false);
    expect(state.failure()).toBe('INVALID_IMAGE');
  });

  it('removes a photo and refreshes the requirements', async () => {
    create(aPublicProfile({ photos: [aPhoto({ id: 'p1' })] }));
    await state.load();

    await state.removePhoto('p1');

    expect(state.photos()).toHaveLength(0);
    expect(state.profile()?.missing).toContain('photo');
    expect(state.canRequestReview()).toBe(false);
  });

  it('sends the new order when a photo moves earlier', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];
    create(aPublicProfile({ photos }));
    await state.load();

    await state.reorderPhoto('b', 'earlier');

    expect(repository.reorders).toEqual([['b', 'a']]);
    expect(state.photos().map((photo) => photo.id)).toEqual(['b', 'a']);
  });

  it('does not call the API when the cover moves earlier', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];
    create(aPublicProfile({ photos }));
    await state.load();

    await state.reorderPhoto('a', 'earlier');

    expect(repository.reorders).toHaveLength(0);
  });

  it('keeps the previous order when the API refuses the new one', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];
    create(aPublicProfile({ photos }));
    await state.load();
    repository.rejection = 'UNKNOWN';

    await state.reorderPhoto('b', 'earlier');

    expect(state.photos().map((photo) => photo.id)).toEqual(['a', 'b']);
  });

  it('has no photos before loading', () => {
    create();

    expect(state.photos()).toEqual([]);
    expect(state.canRequestReview()).toBe(false);
  });
});
