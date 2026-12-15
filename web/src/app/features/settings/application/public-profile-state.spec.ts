import { TestBed } from '@angular/core/testing';
import { CENTER_OWNER, courtOwner } from '../domain/image-owner';
import { PublicProfileDraft } from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import {
  aCourtListing,
  anEmptyPublicProfile,
  anImage,
  aPublicProfile,
} from '../testing/a-public-profile';
import { FakePublicProfileRepository } from '../testing/fake-public-profile-repository';
import { PublicProfileState } from './public-profile-state';

const COURT = courtOwner('c1');

function aDraft(overrides: Partial<PublicProfileDraft> = {}): PublicProfileDraft {
  return {
    city: 'Medellín',
    address: 'Calle 10',
    description: 'Canchas sintéticas con parqueadero y cafetería.',
    whatsapp: '573001234567',
    isPublished: false,
    ...overrides,
  };
}

function aFile(type = 'image/jpeg', size = 1000): File {
  return new File([new Uint8Array(size)], 'foto.jpg', { type });
}

describe('PublicProfileState', () => {
  let repository: FakePublicProfileRepository;
  let state: PublicProfileState;

  function create(initial = aPublicProfile()): void {
    repository = new FakePublicProfileRepository(initial);
    TestBed.configureTestingModule({
      providers: [PublicProfileState, { provide: PublicProfileRepository, useValue: repository }],
    });
    state = TestBed.inject(PublicProfileState);
  }

  describe('load', () => {
    it('has no profile and is not loading before the first load', () => {
      create();

      expect(state.profile()).toBeNull();
      expect(state.isLoading()).toBe(false);
    });

    it('is loading until the profile arrives', async () => {
      create();

      const loading = state.load();

      expect(state.isLoading()).toBe(true);
      await loading;
      expect(state.isLoading()).toBe(false);
      expect(state.profile()?.slug).toBe('club-malla');
    });

    it('reports an unknown failure when the API is down', async () => {
      create();
      repository.isDown = true;

      const isLoaded = await state.load();

      expect(isLoaded).toBe(false);
      expect(state.failure()).toBe('UNKNOWN');
      expect(state.profile()).toBeNull();
    });
  });

  describe('save', () => {
    it('keeps the saved profile', async () => {
      create();
      await state.load();

      const isSaved = await state.save(aDraft({ city: 'Cali' }));

      expect(isSaved).toBe(true);
      expect(state.profile()?.city).toBe('Cali');
    });

    it('is saving until the answer arrives', async () => {
      create();
      await state.load();

      const saving = state.save(aDraft());

      expect(state.isSaving()).toBe(true);
      expect(state.isLoading()).toBe(false);
      await saving;
      expect(state.isSaving()).toBe(false);
    });

    it('publishes a complete profile and exposes the public link', async () => {
      create();
      await state.load();

      await state.save(aDraft({ isPublished: true }));

      expect(state.profile()?.isPublished).toBe(true);
      expect(state.profile()?.publicUrl).toBe('https://malla.test/club-malla');
    });

    it('keeps the missing list the API sent when publishing is refused', async () => {
      create(anEmptyPublicProfile());
      await state.load();

      const isSaved = await state.save(aDraft({ city: '', isPublished: true }));

      expect(isSaved).toBe(false);
      expect(state.failure()).toBe('PROFILE_INCOMPLETE');
      expect(state.profile()?.missing).toContain('Escribe la ciudad de tu centro.');
      expect(state.profile()?.canPublish).toBe(false);
      expect(state.profile()?.isPublished).toBe(false);
    });

    it('reports the code of any other refusal', async () => {
      create();
      await state.load();
      repository.rejection = 'SOMETHING_ELSE';

      await state.save(aDraft());

      expect(state.failure()).toBe('SOMETHING_ELSE');
    });

    it('clears the previous failure on the next attempt', async () => {
      create();
      await state.load();
      repository.rejection = 'SOMETHING_ELSE';
      await state.save(aDraft());
      repository.rejection = null;

      await state.save(aDraft());

      expect(state.failure()).toBeNull();
    });
  });

  describe('courts', () => {
    it('shows a court on the web', async () => {
      create(aPublicProfile({ courts: [aCourtListing({ photos: [anImage()] })] }));
      await state.load();

      const isDone = await state.setCourtVisible('c1', true);

      expect(isDone).toBe(true);
      expect(state.profile()?.courts[0].showOnLanding).toBe(true);
    });

    it('reports the failure when a court cannot be changed', async () => {
      create();
      await state.load();
      repository.rejection = 'PROFILE_INCOMPLETE';

      const isDone = await state.setCourtVisible('c1', true);

      expect(isDone).toBe(false);
      expect(state.failure()).toBe('PROFILE_INCOMPLETE');
    });
  });

  describe('upload', () => {
    beforeEach(async () => {
      create(anEmptyPublicProfile());
      await state.load();
    });

    it('uploads a center photo and shows it', async () => {
      const file = aFile();

      const isUploaded = await state.uploadImages(CENTER_OWNER, [file]);

      expect(isUploaded).toBe(true);
      expect(repository.uploads).toEqual([{ owner: CENTER_OWNER, file }]);
      expect(state.imagesOf(CENTER_OWNER)).toHaveLength(1);
    });

    it('refreshes what is missing after the upload', async () => {
      await state.uploadImages(COURT, [aFile()]);

      expect(state.profile()?.missing).not.toContain('Agrega una foto a la cancha Cancha 1.');
    });

    it('uploads several files in order', async () => {
      const files = [aFile(), aFile()];

      await state.uploadImages(CENTER_OWNER, files);

      expect(repository.uploads.map((upload) => upload.file)).toEqual(files);
      expect(state.imagesOf(CENTER_OWNER)).toHaveLength(2);
    });

    it('reports the progress of the gallery while uploading', async () => {
      const uploading = state.uploadImages(COURT, [aFile(), aFile()]);

      expect(state.uploadProgress(COURT)).toEqual({ done: 0, total: 2 });
      expect(state.uploadProgress(CENTER_OWNER)).toBeNull();
      expect(state.isUploading()).toBe(true);
      await uploading;
      expect(state.uploadProgress(COURT)).toBeNull();
      expect(state.isUploading()).toBe(false);
    });

    it('rejects a file that is not an image without calling the API', async () => {
      const isUploaded = await state.uploadImages(CENTER_OWNER, [aFile('application/pdf')]);

      expect(isUploaded).toBe(false);
      expect(state.imageFailure()).toEqual({ ownerKey: 'center', code: 'IMAGE_INVALID' });
      expect(repository.uploads).toEqual([]);
    });

    it('rejects a file over 5 MB without calling the API', async () => {
      const isUploaded = await state.uploadImages(CENTER_OWNER, [
        aFile('image/jpeg', 5 * 1024 * 1024 + 1),
      ]);

      expect(isUploaded).toBe(false);
      expect(state.imageFailure()?.code).toBe('IMAGE_TOO_LARGE');
    });

    it('stops at the court limit of 5 photos', async () => {
      const files = Array.from({ length: 6 }, () => aFile());

      const isUploaded = await state.uploadImages(COURT, files);

      expect(isUploaded).toBe(false);
      expect(state.imagesOf(COURT)).toHaveLength(5);
      expect(state.imageFailure()).toEqual({ ownerKey: 'court:c1', code: 'IMAGE_LIMIT' });
    });

    it('stops at the center limit of 6 photos', async () => {
      const files = Array.from({ length: 7 }, () => aFile());

      await state.uploadImages(CENTER_OWNER, files);

      expect(state.imagesOf(CENTER_OWNER)).toHaveLength(6);
      expect(state.imageFailure()?.code).toBe('IMAGE_LIMIT');
    });

    it('reports the API code of a refused upload on that gallery only', async () => {
      repository.rejection = 'IMAGE_STORE_UNAVAILABLE';

      await state.uploadImages(COURT, [aFile()]);

      expect(state.imageFailure()).toEqual({
        ownerKey: 'court:c1',
        code: 'IMAGE_STORE_UNAVAILABLE',
      });
      expect(state.failure()).toBeNull();
      expect(state.uploadProgress(COURT)).toBeNull();
    });

    it('clears the image failure on the next upload', async () => {
      await state.uploadImages(CENTER_OWNER, [aFile('application/pdf')]);

      await state.uploadImages(CENTER_OWNER, [aFile()]);

      expect(state.imageFailure()).toBeNull();
    });
  });

  describe('remove', () => {
    beforeEach(async () => {
      create(
        aPublicProfile({
          centerPhotos: [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })],
        }),
      );
      await state.load();
    });

    it('deletes an image and refreshes the profile', async () => {
      const isRemoved = await state.removeImage(CENTER_OWNER, 'a');

      expect(isRemoved).toBe(true);
      expect(repository.removals).toEqual(['a']);
      expect(state.imagesOf(CENTER_OWNER).map((image) => image.id)).toEqual(['b']);
    });

    it('is changing until the deletion ends', async () => {
      const removing = state.removeImage(CENTER_OWNER, 'a');

      expect(state.isChanging()).toBe(true);
      await removing;
      expect(state.isChanging()).toBe(false);
    });

    it('reports the failure on the gallery when the deletion is refused', async () => {
      repository.rejection = 'SOMETHING_ELSE';

      const isRemoved = await state.removeImage(CENTER_OWNER, 'a');

      expect(isRemoved).toBe(false);
      expect(state.imageFailure()).toEqual({ ownerKey: 'center', code: 'SOMETHING_ELSE' });
      expect(state.imagesOf(CENTER_OWNER)).toHaveLength(2);
    });
  });

  describe('reorder', () => {
    beforeEach(async () => {
      create(
        aPublicProfile({
          centerPhotos: [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })],
        }),
      );
      await state.load();
    });

    it('sends the new order and shows it', async () => {
      const isMoved = await state.moveImage(CENTER_OWNER, 'b', 'earlier');

      expect(isMoved).toBe(true);
      expect(repository.reorders).toEqual([{ owner: CENTER_OWNER, ids: ['b', 'a'] }]);
      expect(state.imagesOf(CENTER_OWNER).map((image) => image.id)).toEqual(['b', 'a']);
    });

    it('does not call the API when the image cannot move', async () => {
      await state.moveImage(CENTER_OWNER, 'a', 'earlier');

      expect(repository.reorders).toEqual([]);
    });

    it('keeps the order when the API refuses it', async () => {
      repository.rejection = 'SOMETHING_ELSE';

      const isMoved = await state.moveImage(CENTER_OWNER, 'b', 'earlier');

      expect(isMoved).toBe(false);
      expect(state.imagesOf(CENTER_OWNER).map((image) => image.id)).toEqual(['a', 'b']);
      expect(state.imageFailure()?.code).toBe('SOMETHING_ELSE');
    });
  });

  describe('before loading', () => {
    it('does nothing when asked to reorder', async () => {
      create();

      expect(await state.moveImage(CENTER_OWNER, 'a', 'later')).toBe(true);
      expect(repository.reorders).toEqual([]);
    });
  });
});
