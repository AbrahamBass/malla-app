import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NewEnrollment } from '../domain/new-enrollment';
import { anAvailability, aSession } from '../testing/builders';
import { ClassHttpRepository } from './class-http-repository';

const CLASSES_URL = '/api/classes';

const enrollment: NewEnrollment = {
  instructorId: 'instructor-1',
  offerId: 'offer-1',
  date: '2026-10-08',
  startHour: 9,
  customerPhone: '3001234567',
  customerName: 'Ana Torres',
};

describe('ClassHttpRepository', () => {
  let repository: ClassHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ClassHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(ClassHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('lists the sessions of a date range', async () => {
    const result = repository.listSessions({ from: '2026-10-05', to: '2026-10-11' });

    const pending = server.expectOne((request) => request.url === CLASSES_URL);
    pending.flush([aSession()]);

    expect(pending.request.method).toBe('GET');
    expect(pending.request.params.toString()).toBe('from=2026-10-05&to=2026-10-11');
    expect((await result)[0]).toMatchObject({ id: 'session-1', seats: [{ id: 'seat-1' }] });
  });

  it('reads the availability of an instructor on a date', async () => {
    const result = repository.availability('instructor-1', '2026-10-08');

    const pending = server.expectOne((request) => request.url === `${CLASSES_URL}/availability`);
    pending.flush(anAvailability());

    expect(pending.request.params.toString()).toBe('instructorId=instructor-1&date=2026-10-08');
    expect((await result).slots).toHaveLength(2);
  });

  it('enrolls a student with an idempotency key', async () => {
    const result = repository.enroll(enrollment);

    const pending = server.expectOne(`${CLASSES_URL}/enrollments`);
    pending.flush({ id: 'seat-9' }, { status: 201, statusText: 'Created' });

    expect(pending.request.method).toBe('POST');
    expect(pending.request.body).toEqual(enrollment);
    expect(pending.request.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
    await expect(result).resolves.toBeUndefined();
  });

  it('uses a fresh idempotency key for every attempt', () => {
    void repository.enroll(enrollment);
    void repository.enroll(enrollment);

    const keys = server
      .match(`${CLASSES_URL}/enrollments`)
      .map((request) => request.request.headers.get('Idempotency-Key'));

    expect(keys[0]).not.toBeNull();
    expect(keys[0]).not.toBe(keys[1]);
  });

  it('leaves out the name when it is empty', async () => {
    const result = repository.enroll({ ...enrollment, customerName: '' });

    const pending = server.expectOne(`${CLASSES_URL}/enrollments`);
    pending.flush({}, { status: 201, statusText: 'Created' });

    expect('customerName' in pending.request.body).toBe(false);
    await result;
  });

  it.each([
    ['INSTRUCTOR_NOT_FOUND', 404],
    ['OFFER_NOT_FOUND', 404],
    ['CUSTOMER_NOT_FOUND', 404],
    ['TIME_CONFLICT', 409],
    ['CLASS_FULL', 409],
    ['ALREADY_ENROLLED', 409],
    ['CLASS_OFFER_MISMATCH', 409],
  ])('reports the %s code of a refused enrollment', async (code, status) => {
    const result = repository.enroll(enrollment);

    server.expectOne(`${CLASSES_URL}/enrollments`).flush({ code }, { status, statusText: 'Error' });

    await expect(result).rejects.toMatchObject({ code });
  });

  it('cancels one enrollment with DELETE', async () => {
    const result = repository.cancelEnrollment('seat-1');

    const pending = server.expectOne(`${CLASSES_URL}/enrollments/seat-1`);
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(pending.request.method).toBe('DELETE');
    await expect(result).resolves.toBeUndefined();
  });

  it('cancels a whole class with POST', async () => {
    const result = repository.cancelSession('session-1');

    const pending = server.expectOne(`${CLASSES_URL}/sessions/session-1/cancel`);
    pending.flush(null, { status: 204, statusText: 'No Content' });

    expect(pending.request.method).toBe('POST');
    await expect(result).resolves.toBeUndefined();
  });

  it('reports an unknown code when the API does not answer with one', async () => {
    const result = repository.cancelSession('session-1');

    server
      .expectOne(`${CLASSES_URL}/sessions/session-1/cancel`)
      .flush(null, { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toMatchObject({ code: 'UNKNOWN' });
  });
});
