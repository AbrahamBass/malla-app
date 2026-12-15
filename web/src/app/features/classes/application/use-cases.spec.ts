import { TestBed } from '@angular/core/testing';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { InstructorIncompleteError } from '../domain/instructor-incomplete-error';
import { FakeClassRepository } from '../testing/fake-class-repository';
import { FakeInstructorRepository } from '../testing/fake-instructor-repository';
import { provideClassesTesting } from '../testing/provide-classes-testing';
import { CancelClassSession } from './cancel-class-session';
import { CancelEnrollment } from './cancel-enrollment';
import { CreateInstructor } from './create-instructor';
import { EnrollStudent } from './enroll-student';
import { GetClassAvailability } from './get-class-availability';
import { ListClassSessions } from './list-class-sessions';
import { ListInstructors } from './list-instructors';
import { SaveInstructorOffers } from './save-instructor-offers';
import { SaveInstructorSchedule } from './save-instructor-schedule';
import { UpdateInstructor } from './update-instructor';
import { UploadInstructorPhoto } from './upload-instructor-photo';

describe('class use cases', () => {
  let instructors: FakeInstructorRepository;
  let classes: FakeClassRepository;

  beforeEach(() => {
    instructors = new FakeInstructorRepository();
    classes = new FakeClassRepository();
    TestBed.configureTestingModule({
      providers: provideClassesTesting({ instructors, classes }),
    });
  });

  const draft = { name: ' Lucía Ramos ', bio: ' Hola ', category: ' Pádel ', isActive: true };

  describe('ListInstructors', () => {
    it('lists the instructors of the repository', async () => {
      const result = await TestBed.inject(ListInstructors).execute();

      expect(result.map((instructor) => instructor.id)).toEqual(['instructor-1', 'instructor-2']);
    });
  });

  describe('CreateInstructor', () => {
    it('creates the instructor inactive with trimmed text', async () => {
      const created = await TestBed.inject(CreateInstructor).execute(draft);

      expect(created).toMatchObject({ name: 'Lucía Ramos', category: 'Pádel', isActive: false });
      expect(instructors.created).toEqual([
        { name: 'Lucía Ramos', bio: 'Hola', category: 'Pádel', isActive: false },
      ]);
    });

    it('refuses a draft without a name before calling the repository', async () => {
      await expect(
        TestBed.inject(CreateInstructor).execute({ ...draft, name: ' ' }),
      ).rejects.toMatchObject({ code: 'NAME_REQUIRED' });
      expect(instructors.created).toEqual([]);
    });
  });

  describe('UpdateInstructor', () => {
    it('updates the data with trimmed text', async () => {
      await TestBed.inject(UpdateInstructor).execute('instructor-1', draft);

      expect(instructors.updates).toEqual([
        {
          id: 'instructor-1',
          draft: { name: 'Lucía Ramos', bio: 'Hola', category: 'Pádel', isActive: true },
        },
      ]);
    });

    it('refuses a bio above 240 characters', async () => {
      await expect(
        TestBed.inject(UpdateInstructor).execute('instructor-1', {
          ...draft,
          bio: 'a'.repeat(241),
        }),
      ).rejects.toMatchObject({ code: 'BIO_TOO_LONG' });
    });

    it('fails with the missing list when an incomplete instructor is activated', async () => {
      await expect(
        TestBed.inject(UpdateInstructor).execute('instructor-2', draft),
      ).rejects.toBeInstanceOf(InstructorIncompleteError);
    });

    it('deactivates an instructor', async () => {
      const updated = await TestBed.inject(UpdateInstructor).execute('instructor-1', {
        ...draft,
        isActive: false,
      });

      expect(updated.isActive).toBe(false);
    });
  });

  describe('SaveInstructorSchedule', () => {
    it('saves a valid schedule', async () => {
      const schedule = {
        windows: [{ weekday: 'tuesday', startHour: 9, endHour: 11 }],
        daysOff: ['2026-12-25'],
      } as const;

      const saved = await TestBed.inject(SaveInstructorSchedule).execute('instructor-1', schedule);

      expect(saved.windows).toEqual(schedule.windows);
      expect(instructors.schedules).toHaveLength(1);
    });

    it('refuses overlapping windows without calling the repository', async () => {
      const schedule = {
        windows: [
          { weekday: 'tuesday', startHour: 9, endHour: 12 },
          { weekday: 'tuesday', startHour: 11, endHour: 13 },
        ],
        daysOff: [],
      } as const;

      await expect(
        TestBed.inject(SaveInstructorSchedule).execute('instructor-1', schedule),
      ).rejects.toMatchObject({ code: 'OVERLAPPING_WINDOWS' });
      expect(instructors.schedules).toEqual([]);
    });

    it('refuses an inverted range', async () => {
      const schedule = {
        windows: [{ weekday: 'monday', startHour: 12, endHour: 8 }],
        daysOff: [],
      } as const;

      await expect(
        TestBed.inject(SaveInstructorSchedule).execute('instructor-1', schedule),
      ).rejects.toMatchObject({ code: 'INVALID_RANGE' });
    });
  });

  describe('SaveInstructorOffers', () => {
    it('saves valid offers and creates the new ones', async () => {
      const offers = [
        { id: 'offer-1', kind: 'individual', price: 70000, capacity: 1, isActive: true },
        { id: null, kind: 'group', price: 25000, capacity: 6, isActive: true },
      ] as const;

      const saved = await TestBed.inject(SaveInstructorOffers).execute('instructor-1', offers);

      expect(saved.offers[0]).toMatchObject({ id: 'offer-1', price: 70000 });
      expect(saved.offers[1].id).toMatch(/^new-offer-/);
    });

    it('refuses a group of one seat without calling the repository', async () => {
      const offers = [
        { id: null, kind: 'group', price: 25000, capacity: 1, isActive: true },
      ] as const;

      await expect(
        TestBed.inject(SaveInstructorOffers).execute('instructor-1', offers),
      ).rejects.toMatchObject({ code: 'INVALID_CAPACITY' });
      expect(instructors.offerSaves).toEqual([]);
    });

    it('refuses a price of zero', async () => {
      const offers = [
        { id: null, kind: 'individual', price: 0, capacity: 1, isActive: true },
      ] as const;

      await expect(
        TestBed.inject(SaveInstructorOffers).execute('instructor-1', offers),
      ).rejects.toMatchObject({ code: 'INVALID_PRICE' });
    });
  });

  describe('UploadInstructorPhoto', () => {
    it('uploads the photo and returns the refreshed instructor', async () => {
      const file = new File(['x'], 'profe.png', { type: 'image/png' });

      const refreshed = await TestBed.inject(UploadInstructorPhoto).execute('instructor-2', file);

      expect(instructors.uploads).toEqual([{ id: 'instructor-2', file }]);
      expect(refreshed.photo?.id).toMatch(/^new-photo-/);
      expect(refreshed.missing).not.toContain('Agrega la foto del profe.');
    });

    it('refuses a file that is not a supported image', async () => {
      const file = new File(['x'], 'profe.gif', { type: 'image/gif' });

      await expect(
        TestBed.inject(UploadInstructorPhoto).execute('instructor-1', file),
      ).rejects.toMatchObject({ code: 'IMAGE_INVALID' });
      expect(instructors.uploads).toEqual([]);
    });

    it('refuses a file above 5 MB', async () => {
      const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', {
        type: 'image/png',
      });

      await expect(
        TestBed.inject(UploadInstructorPhoto).execute('instructor-1', file),
      ).rejects.toMatchObject({ code: 'IMAGE_TOO_LARGE' });
    });
  });

  describe('ListClassSessions and GetClassAvailability', () => {
    it('lists the sessions of the range', async () => {
      const result = await TestBed.inject(ListClassSessions).execute({
        from: '2026-10-05',
        to: '2026-10-11',
      });

      expect(result).toHaveLength(1);
      expect(classes.ranges).toEqual([{ from: '2026-10-05', to: '2026-10-11' }]);
    });

    it('reads the availability of an instructor on a date', async () => {
      const result = await TestBed.inject(GetClassAvailability).execute(
        'instructor-1',
        '2026-10-08',
      );

      expect(result.slots).toHaveLength(2);
      expect(classes.availabilityRequests).toEqual([
        { instructorId: 'instructor-1', date: '2026-10-08' },
      ]);
    });
  });

  describe('EnrollStudent', () => {
    const enrollment = {
      instructorId: 'instructor-1',
      offerId: 'offer-1',
      date: '2026-10-08',
      startHour: 9,
      customerPhone: ' 3001234567 ',
      customerName: ' Ana ',
    } as const;

    it('enrolls the student with trimmed contact data', async () => {
      await TestBed.inject(EnrollStudent).execute(enrollment);

      expect(classes.enrollments).toEqual([
        { ...enrollment, customerPhone: '3001234567', customerName: 'Ana' },
      ]);
    });

    it('refuses an invalid phone without calling the repository', async () => {
      await expect(
        TestBed.inject(EnrollStudent).execute({ ...enrollment, customerPhone: '12' }),
      ).rejects.toMatchObject({ code: 'PHONE_INVALID' });
      expect(classes.enrollments).toEqual([]);
    });

    it('lets the rejection of the API through', async () => {
      classes.rejection = 'CLASS_FULL';

      await expect(TestBed.inject(EnrollStudent).execute(enrollment)).rejects.toBeInstanceOf(
        RejectedChangeError,
      );
    });
  });

  describe('CancelEnrollment and CancelClassSession', () => {
    it('cancels one seat', async () => {
      await TestBed.inject(CancelEnrollment).execute('seat-1');

      expect(classes.cancelledEnrollments).toEqual(['seat-1']);
    });

    it('cancels a whole class', async () => {
      await TestBed.inject(CancelClassSession).execute('session-1');

      expect(classes.cancelledSessions).toEqual(['session-1']);
    });
  });
});
