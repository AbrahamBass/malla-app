import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { aPhoto, aPublicProfile } from '../testing/a-public-profile';
import { PublicProfileDto } from './public-profile-dto';
import { PublicProfileHttpRepository } from './public-profile-http-repository';

const ENDPOINT = '/api/public-profile';
const PHOTOS = '/api/public-profile/photos';

function aDto(overrides: Partial<PublicProfileDto> = {}): PublicProfileDto {
  return { ...aPublicProfile(), status: 'pendingReview', ...overrides };
}

describe('PublicProfileHttpRepository', () => {
  let repository: PublicProfileHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PublicProfileHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(PublicProfileHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('reads the profile and maps its status', async () => {
    const profile = repository.get();

    server.expectOne({ method: 'GET', url: ENDPOINT }).flush(aDto());

    expect((await profile).status).toBe('pending_review');
  });

  it('saves the draft and returns the profile', async () => {
    const saving = repository.save(aPublicProfile({ department: null }));

    const request = server.expectOne({ method: 'PUT', url: ENDPOINT });
    request.flush(aDto({ status: 'draft' }));

    expect(request.request.body.city).toBe('Medellín');
    expect(request.request.body.sports).toEqual(['Fútbol 5']);
    expect((await saving).status).toBe('draft');
  });

  it('submits the profile for review', async () => {
    const submission = repository.submit();

    server.expectOne({ method: 'POST', url: `${ENDPOINT}/submit` }).flush(aDto());

    expect((await submission).status).toBe('pending_review');
  });

  it('rejects an incomplete submission with the API code', async () => {
    const submission = repository.submit();

    server
      .expectOne({ method: 'POST', url: `${ENDPOINT}/submit` })
      .flush({ code: 'PROFILE_INCOMPLETE' }, { status: 409, statusText: 'Conflict' });

    await expect(submission).rejects.toMatchObject({ code: 'PROFILE_INCOMPLETE' });
    await expect(submission).rejects.toBeInstanceOf(RejectedChangeError);
  });

  it('uploads a photo as multipart with the file field', async () => {
    const file = new File(['x'], 'cancha.jpg', { type: 'image/jpeg' });

    const upload = repository.uploadPhoto(file);

    const request = server.expectOne({ method: 'POST', url: PHOTOS });
    request.flush(aPhoto({ id: 'new' }));

    expect((request.request.body as FormData).get('file')).toBe(file);
    expect((await upload).id).toBe('new');
  });

  it('rejects an invalid image with the API code', async () => {
    const upload = repository.uploadPhoto(new File(['x'], 'a.gif', { type: 'image/gif' }));

    server
      .expectOne({ method: 'POST', url: PHOTOS })
      .flush({ code: 'INVALID_IMAGE' }, { status: 400, statusText: 'Bad Request' });

    await expect(upload).rejects.toMatchObject({ code: 'INVALID_IMAGE' });
  });

  it('deletes a photo', async () => {
    const removal = repository.removePhoto('p1');

    server
      .expectOne({ method: 'DELETE', url: `${PHOTOS}/p1` })
      .flush(null, { status: 204, statusText: 'No Content' });

    await expect(removal).resolves.toBeUndefined();
  });

  it('sends the new photo order', async () => {
    const reorder = repository.reorderPhotos(['b', 'a']);

    const request = server.expectOne({ method: 'PUT', url: `${PHOTOS}/order` });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(request.request.body).toEqual({ ids: ['b', 'a'] });
    await expect(reorder).resolves.toBeUndefined();
  });
});
