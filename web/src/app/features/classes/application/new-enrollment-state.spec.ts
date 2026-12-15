import { TestBed } from '@angular/core/testing';
import { anAvailability } from '../testing/builders';
import { FakeClassRepository } from '../testing/fake-class-repository';
import { createClassesFakes, provideClassesTesting } from '../testing/provide-classes-testing';
import { ClassesState } from './classes-state';
import { NewEnrollmentState } from './new-enrollment-state';

describe('NewEnrollmentState', () => {
  let classes: FakeClassRepository;
  let state: NewEnrollmentState;

  beforeEach(() => {
    const fakes = createClassesFakes();
    classes = fakes.classes;
    TestBed.configureTestingModule({ providers: provideClassesTesting(fakes) });
    state = TestBed.inject(NewEnrollmentState);
  });

  const enrollment = {
    instructorId: 'instructor-1',
    offerId: 'offer-1',
    date: '2026-10-08',
    startHour: 9,
    customerPhone: '3001234567',
    customerName: 'Ana Torres',
  } as const;

  describe('availability', () => {
    it('starts without availability', () => {
      expect(state.availability()).toBeNull();
      expect(state.isLoadingAvailability()).toBe(false);
    });

    it('loads the availability of the instructor and date', async () => {
      await state.loadAvailability('instructor-1', '2026-10-08');

      expect(state.availability()).toEqual(anAvailability());
      expect(classes.availabilityRequests).toEqual([
        { instructorId: 'instructor-1', date: '2026-10-08' },
      ]);
    });

    it('is loading while the request is pending', async () => {
      const pending = state.loadAvailability('instructor-1', '2026-10-08');

      expect(state.isLoadingAvailability()).toBe(true);
      await pending;
      expect(state.isLoadingAvailability()).toBe(false);
    });

    it('marks a failed load', async () => {
      classes.isAvailabilityDown = true;

      await state.loadAvailability('instructor-1', '2026-10-08');

      expect(state.hasAvailabilityFailed()).toBe(true);
      expect(state.availability()).toBeNull();
    });

    it('forgets the previous availability when another one is requested', async () => {
      await state.loadAvailability('instructor-1', '2026-10-08');

      const pending = state.loadAvailability('instructor-1', '2026-10-09');

      expect(state.availability()).toBeNull();
      await pending;
    });

    it('clears the availability', async () => {
      await state.loadAvailability('instructor-1', '2026-10-08');

      state.clearAvailability();

      expect(state.availability()).toBeNull();
      expect(state.hasAvailabilityFailed()).toBe(false);
    });

    it('ignores a response that arrives after clearing', async () => {
      const pending = state.loadAvailability('instructor-1', '2026-10-08');

      state.clearAvailability();
      await pending;

      expect(state.availability()).toBeNull();
    });
  });

  describe('enroll', () => {
    it('enrolls the student and reloads the week of classes', async () => {
      const classesState = TestBed.inject(ClassesState);

      expect(await state.enroll(enrollment)).toBe(true);

      expect(classes.enrollments).toEqual([enrollment]);
      expect(classes.ranges).toHaveLength(1);
      expect(classesState.sessions()).toHaveLength(1);
    });

    it('is saving only while the request runs', async () => {
      const pending = state.enroll(enrollment);

      expect(state.isSaving()).toBe(true);
      await pending;
      expect(state.isSaving()).toBe(false);
    });

    it.each(['TIME_CONFLICT', 'CLASS_FULL', 'ALREADY_ENROLLED', 'CUSTOMER_NOT_FOUND'])(
      'keeps the code %s of a rejected enrollment',
      async (code) => {
        classes.rejection = code;

        expect(await state.enroll(enrollment)).toBe(false);

        expect(state.failure()).toBe(code);
        expect(classes.ranges).toEqual([]);
      },
    );

    it('rejects an invalid phone with its own code', async () => {
      expect(await state.enroll({ ...enrollment, customerPhone: '1' })).toBe(false);

      expect(state.failure()).toBe('PHONE_INVALID');
    });

    it('reports an unknown code when the repository breaks', async () => {
      classes.isDown = true;

      await state.enroll(enrollment);

      expect(state.failure()).toBe('UNKNOWN');
    });

    it('clears the failure on demand and on the next attempt', async () => {
      classes.rejection = 'CLASS_FULL';
      await state.enroll(enrollment);

      state.clearFailure();
      expect(state.failure()).toBeNull();

      await state.enroll(enrollment);
      classes.rejection = null;
      await state.enroll(enrollment);
      expect(state.failure()).toBeNull();
    });
  });
});
