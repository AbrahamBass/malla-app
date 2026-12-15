import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { InstructorIncompleteError } from '../domain/instructor-incomplete-error';
import { aPhoto, anInstructor } from '../testing/builders';
import { InstructorDto } from './class-dto';
import { InstructorHttpRepository } from './instructor-http-repository';

const INSTRUCTORS_URL = '/api/instructors';
const IMAGES_URL = '/api/images';

const dto: InstructorDto = { ...anInstructor(), bio: null as string | null };

describe('InstructorHttpRepository', () => {
  let repository: InstructorHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [InstructorHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(InstructorHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('lists the instructors turning a missing bio into text', async () => {
    const result = repository.list();

    const pending = server.expectOne(INSTRUCTORS_URL);
    pending.flush([dto]);

    expect(pending.request.method).toBe('GET');
    expect((await result)[0]).toMatchObject({ id: 'instructor-1', bio: '', category: 'Pádel' });
  });

  it('reads one instructor', async () => {
    const result = repository.get('instructor-1');

    const pending = server.expectOne(`${INSTRUCTORS_URL}/instructor-1`);
    pending.flush(dto);

    expect(pending.request.method).toBe('GET');
    expect((await result).name).toBe('Carlos Peña');
  });

  it('creates an instructor with POST', async () => {
    const draft = { name: 'Lucía', bio: 'Hola', category: 'Pádel', isActive: false };
    const result = repository.create(draft);

    const pending = server.expectOne(INSTRUCTORS_URL);
    pending.flush({ ...dto, ...draft }, { status: 201, statusText: 'Created' });

    expect(pending.request.method).toBe('POST');
    expect(pending.request.body).toEqual(draft);
    expect((await result).name).toBe('Lucía');
  });

  it('updates the data of an instructor with PUT', async () => {
    const draft = { name: 'Lucía', bio: 'Hola', category: 'Pádel', isActive: true };
    const result = repository.update('instructor-1', draft);

    const pending = server.expectOne(`${INSTRUCTORS_URL}/instructor-1`);
    pending.flush({ ...dto, ...draft });

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual(draft);
    expect((await result).isActive).toBe(true);
  });

  it('turns a 409 INSTRUCTOR_INCOMPLETE into an error with the missing list', async () => {
    const result = repository.update('instructor-1', {
      name: 'Lucía',
      bio: '',
      category: 'Pádel',
      isActive: true,
    });

    server.expectOne(`${INSTRUCTORS_URL}/instructor-1`).flush(
      {
        status: 409,
        code: 'INSTRUCTOR_INCOMPLETE',
        missing: ['Agrega la foto del profe.', 'Crea al menos una modalidad activa.'],
      },
      { status: 409, statusText: 'Conflict' },
    );

    await expect(result).rejects.toBeInstanceOf(InstructorIncompleteError);
    await expect(result).rejects.toMatchObject({
      code: 'INSTRUCTOR_INCOMPLETE',
      missing: ['Agrega la foto del profe.', 'Crea al menos una modalidad activa.'],
    });
  });

  it('tolerates a 409 INSTRUCTOR_INCOMPLETE without a missing list', async () => {
    const result = repository.saveSchedule('instructor-1', { windows: [], daysOff: [] });

    server
      .expectOne(`${INSTRUCTORS_URL}/instructor-1/schedule`)
      .flush({ code: 'INSTRUCTOR_INCOMPLETE' }, { status: 409, statusText: 'Conflict' });

    await expect(result).rejects.toMatchObject({ missing: [] });
  });

  it('replaces the whole schedule with PUT', async () => {
    const schedule = {
      windows: [{ weekday: 'monday', startHour: 8, endHour: 12 }],
      daysOff: ['2026-12-25'],
    } as const;
    const result = repository.saveSchedule('instructor-1', schedule);

    const pending = server.expectOne(`${INSTRUCTORS_URL}/instructor-1/schedule`);
    pending.flush({ ...dto, ...schedule });

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual(schedule);
    expect((await result).daysOff).toEqual(['2026-12-25']);
  });

  it.each([
    ['OVERLAPPING_WINDOWS', 400],
    ['INVALID_RANGE', 400],
  ])('reports the %s code of a refused schedule', async (code, status) => {
    const result = repository.saveSchedule('instructor-1', { windows: [], daysOff: [] });

    server
      .expectOne(`${INSTRUCTORS_URL}/instructor-1/schedule`)
      .flush({ code }, { status, statusText: 'Error' });

    await expect(result).rejects.toBeInstanceOf(RejectedChangeError);
    await expect(result).rejects.toMatchObject({ code });
  });

  it('saves the offers keeping the ids of the existing rows', async () => {
    const offers = [
      { id: 'offer-1', kind: 'individual', price: 60000, capacity: 1, isActive: true },
      { id: null, kind: 'group', price: 30000, capacity: 4, isActive: false },
    ] as const;
    const result = repository.saveOffers('instructor-1', offers);

    const pending = server.expectOne(`${INSTRUCTORS_URL}/instructor-1/offers`);
    pending.flush(dto);

    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual({ offers });
    await result;
  });

  it('reports INVALID_CAPACITY from a refused offer list', async () => {
    const result = repository.saveOffers('instructor-1', []);

    server
      .expectOne(`${INSTRUCTORS_URL}/instructor-1/offers`)
      .flush({ code: 'INVALID_CAPACITY' }, { status: 400, statusText: 'Bad Request' });

    await expect(result).rejects.toMatchObject({ code: 'INVALID_CAPACITY' });
  });

  it('uploads the photo as multipart owned by the instructor', async () => {
    const file = new File(['x'], 'profe.png', { type: 'image/png' });
    const result = repository.uploadPhoto('instructor-1', file);

    const pending = server.expectOne(IMAGES_URL);
    pending.flush(aPhoto({ id: 'new' }), { status: 201, statusText: 'Created' });

    const body = pending.request.body as FormData;
    expect(pending.request.method).toBe('POST');
    expect(body).toBeInstanceOf(FormData);
    expect((body.get('file') as File).name).toBe('profe.png');
    expect(body.get('ownerType')).toBe('instructor');
    expect(body.get('ownerId')).toBe('instructor-1');
    expect((await result).id).toBe('new');
  });

  it.each([
    ['IMAGE_INVALID', 400],
    ['IMAGE_TOO_LARGE', 400],
    ['IMAGE_STORE_UNAVAILABLE', 503],
  ])('reports the %s code of a refused photo', async (code, status) => {
    const result = repository.uploadPhoto('instructor-1', new File(['x'], 'a.png'));

    server.expectOne(IMAGES_URL).flush({ code }, { status, statusText: 'Error' });

    await expect(result).rejects.toMatchObject({ code });
  });

  it('reports an unknown code when the API does not answer with one', async () => {
    const result = repository.list();

    server.expectOne(INSTRUCTORS_URL).flush(null, { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toMatchObject({ code: 'UNKNOWN' });
  });
});
