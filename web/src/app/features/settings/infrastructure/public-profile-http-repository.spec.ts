import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { CENTER_OWNER, courtOwner } from '../domain/image-owner';
import { ProfileIncompleteError } from '../domain/profile-incomplete-error';
import { anImage } from '../testing/a-public-profile';
import { PublicProfileDto } from './public-profile-dto';
import { PublicProfileHttpRepository } from './public-profile-http-repository';

const PROFILE_URL = '/api/public-profile';
const IMAGES_URL = '/api/images';

const dto: PublicProfileDto = {
  slug: 'club-malla',
  city: 'Medellín',
  address: 'Calle 10',
  description: 'Canchas sintéticas con parqueadero.',
  whatsapp: '573001234567',
  isPublished: false,
  hiddenByPlatform: false,
  publicUrl: null,
  canPublish: false,
  missing: ['Agrega una foto a la cancha Cancha 1.'],
  centerPhotos: [],
  courts: [
    {
      courtId: 'c1',
      name: 'Cancha 1',
      category: 'Fútbol',
      showOnLanding: false,
      photos: [],
    },
  ],
};

describe('PublicProfileHttpRepository', () => {
  let repository: PublicProfileHttpRepository;
  let server: HttpTestingController;
  const file = new File(['x'], 'cancha.png', { type: 'image/png' });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PublicProfileHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(PublicProfileHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('reads the public profile', async () => {
    const result = repository.get();

    const pending = server.expectOne(PROFILE_URL);
    pending.flush(dto);

    expect(pending.request.method).toBe('GET');
    expect(await result).toMatchObject({ slug: 'club-malla', canPublish: false });
  });

  it('saves the editable fields with PUT', async () => {
    const draft = {
      city: 'Cali',
      address: 'Av 1',
      description: 'Una descripción larga de prueba.',
      whatsapp: '573001234567',
      isPublished: true,
    };
    const result = repository.save(draft);

    const pending = server.expectOne(PROFILE_URL);
    pending.flush({ ...dto, ...draft, publicUrl: 'https://malla.test/cali/club-malla' });

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual(draft);
    expect((await result).publicUrl).toBe('https://malla.test/cali/club-malla');
  });

  it('turns a 409 PROFILE_INCOMPLETE into an error with the missing list', async () => {
    const result = repository.save({
      city: '',
      address: '',
      description: '',
      whatsapp: '',
      isPublished: true,
    });

    server.expectOne(PROFILE_URL).flush(
      {
        status: 409,
        code: 'PROFILE_INCOMPLETE',
        missing: ['Escribe la ciudad.', 'Agrega fotos.'],
      },
      { status: 409, statusText: 'Conflict' },
    );

    await expect(result).rejects.toBeInstanceOf(ProfileIncompleteError);
    await expect(result).rejects.toMatchObject({
      code: 'PROFILE_INCOMPLETE',
      missing: ['Escribe la ciudad.', 'Agrega fotos.'],
    });
  });

  it('tolerates a 409 PROFILE_INCOMPLETE without a missing list', async () => {
    const result = repository.save({
      city: '',
      address: '',
      description: '',
      whatsapp: '',
      isPublished: true,
    });

    server
      .expectOne(PROFILE_URL)
      .flush({ code: 'PROFILE_INCOMPLETE' }, { status: 409, statusText: 'Conflict' });

    await expect(result).rejects.toMatchObject({ missing: [] });
  });

  it('shows or hides a court with PUT', async () => {
    const result = repository.setCourtVisible('c1', true);

    const pending = server.expectOne(`${PROFILE_URL}/courts/c1`);
    pending.flush({ ...dto, courts: [{ ...dto.courts[0], showOnLanding: true }] });

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual({ showOnLanding: true });
    expect((await result).courts[0].showOnLanding).toBe(true);
  });

  it('uploads a center photo as multipart without an owner id', async () => {
    const result = repository.uploadImage(CENTER_OWNER, file);

    const pending = server.expectOne(IMAGES_URL);
    pending.flush(anImage({ id: 'new' }), { status: 201, statusText: 'Created' });

    const body = pending.request.body as FormData;
    expect(pending.request.method).toBe('POST');
    expect(body).toBeInstanceOf(FormData);
    expect(body.get('file')).toBeInstanceOf(File);
    expect((body.get('file') as File).name).toBe('cancha.png');
    expect(body.get('ownerType')).toBe('center');
    expect(body.has('ownerId')).toBe(false);
    expect((await result).id).toBe('new');
  });

  it('uploads a court photo with the court id', async () => {
    const result = repository.uploadImage(courtOwner('c1'), file);

    const pending = server.expectOne(IMAGES_URL);
    pending.flush(anImage({ id: 'new' }), { status: 201, statusText: 'Created' });

    const body = pending.request.body as FormData;
    expect(body.get('ownerType')).toBe('court');
    expect(body.get('ownerId')).toBe('c1');
    await result;
  });

  it.each([
    ['IMAGE_INVALID', 400],
    ['IMAGE_TOO_LARGE', 400],
    ['IMAGE_LIMIT', 409],
    ['IMAGE_STORE_UNAVAILABLE', 503],
  ])('reports the %s code of a refused upload', async (code, status) => {
    const result = repository.uploadImage(CENTER_OWNER, file);

    server.expectOne(IMAGES_URL).flush({ code }, { status, statusText: 'Error' });

    await expect(result).rejects.toBeInstanceOf(RejectedChangeError);
    await expect(result).rejects.toMatchObject({ code });
  });

  it('reports an unknown code when the API does not answer with one', async () => {
    const result = repository.get();

    server.expectOne(PROFILE_URL).flush(null, { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toMatchObject({ code: 'UNKNOWN' });
  });

  it('deletes an image', async () => {
    const result = repository.removeImage('img-1');

    const pending = server.expectOne(`${IMAGES_URL}/img-1`);
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(pending.request.method).toBe('DELETE');
    await expect(result).resolves.toBeUndefined();
  });

  it('sends the new order of the images of a court', async () => {
    const result = repository.reorderImages(courtOwner('c1'), ['b', 'a']);

    const pending = server.expectOne(`${IMAGES_URL}/order`);
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual({ ownerType: 'court', ownerId: 'c1', ids: ['b', 'a'] });
    await expect(result).resolves.toBeUndefined();
  });

  it('sends the new order of the center photos without an owner id', async () => {
    const result = repository.reorderImages(CENTER_OWNER, ['b', 'a']);

    const pending = server.expectOne(`${IMAGES_URL}/order`);
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(pending.request.body).toEqual({ ownerType: 'center', ids: ['b', 'a'] });
    await result;
  });
});
