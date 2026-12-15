import { TestBed } from '@angular/core/testing';
import { FakeInstructorRepository } from '../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../testing/provide-classes-testing';
import { InstructorsState } from './instructors-state';

describe('InstructorsState', () => {
  let instructors: FakeInstructorRepository;
  let state: InstructorsState;

  beforeEach(() => {
    const fakes = createClassesFakes();
    instructors = fakes.instructors;
    TestBed.configureTestingModule({ providers: provideClassesTesting(fakes) });
    state = TestBed.inject(InstructorsState);
  });

  const draft = { name: 'Lucía Ramos', bio: '', category: 'Pádel', isActive: false };

  describe('load', () => {
    it('starts empty', () => {
      expect(state.items()).toEqual([]);
      expect(state.isLoading()).toBe(false);
      expect(state.hasFailed()).toBe(false);
    });

    it('loads the instructors', async () => {
      await state.load();

      expect(state.items().map((instructor) => instructor.id)).toEqual([
        'instructor-1',
        'instructor-2',
      ]);
    });

    it('exposes only the active instructors for enrolling', async () => {
      await state.load();

      expect(state.active().map((instructor) => instructor.id)).toEqual(['instructor-1']);
    });

    it('is loading while the request is pending', async () => {
      const pending = state.load();

      expect(state.isLoading()).toBe(true);
      await pending;
      expect(state.isLoading()).toBe(false);
    });

    it('marks a failed load and recovers when retried', async () => {
      instructors.isDown = true;
      await state.load();
      expect(state.hasFailed()).toBe(true);

      instructors.isDown = false;
      await state.load();

      expect(state.hasFailed()).toBe(false);
      expect(state.items()).toHaveLength(2);
    });

    it('finds an instructor by id', async () => {
      await state.load();

      expect(state.byId('instructor-2')?.name).toBe('Lucía Ramos');
      expect(state.byId('unknown')).toBeNull();
      expect(state.byId(null)).toBeNull();
    });
  });

  describe('create', () => {
    it('adds the new inactive instructor to the list', async () => {
      await state.load();

      expect(await state.create(draft)).toBe(true);

      expect(state.items()).toHaveLength(3);
      expect(state.items()[2]).toMatchObject({ name: 'Lucía Ramos', isActive: false });
    });

    it('reports a draft that does not pass the rules', async () => {
      expect(await state.create({ ...draft, name: '' })).toBe(false);

      expect(state.failure()).toEqual({ section: 'create', code: 'NAME_REQUIRED', missing: [] });
    });

    it('marks the section as saving only while the request runs', async () => {
      const pending = state.create(draft);

      expect(state.savingSection()).toBe('create');
      await pending;
      expect(state.savingSection()).toBeNull();
    });
  });

  describe('update', () => {
    it('replaces the instructor with the saved data', async () => {
      await state.load();

      await state.update('instructor-1', { ...draft, name: 'Carlos P.', isActive: true });

      expect(state.byId('instructor-1')?.name).toBe('Carlos P.');
    });

    it('activates a complete instructor', async () => {
      await state.load();
      await state.saveSchedule('instructor-2', {
        windows: [{ weekday: 'monday', startHour: 8, endHour: 12 }],
        daysOff: [],
      });
      await state.saveOffers('instructor-2', [
        { id: null, kind: 'individual', price: 50000, capacity: 1, isActive: true },
      ]);
      await state.uploadPhoto('instructor-2', new File(['x'], 'a.png', { type: 'image/png' }));

      expect(await state.update('instructor-2', { ...draft, isActive: true })).toBe(true);

      expect(state.byId('instructor-2')?.isActive).toBe(true);
    });

    it('keeps the instructor inactive and keeps the missing list when activation is refused', async () => {
      await state.load();

      expect(await state.update('instructor-2', { ...draft, isActive: true })).toBe(false);

      expect(state.failure()).toMatchObject({
        section: 'data',
        code: 'INSTRUCTOR_INCOMPLETE',
        missing: [
          'Agrega la foto del profe.',
          'Define al menos una franja semanal.',
          'Crea al menos una modalidad activa.',
        ],
      });
      expect(state.byId('instructor-2')?.isActive).toBe(false);
    });

    it('clears the previous failure on the next attempt', async () => {
      await state.load();
      await state.update('instructor-2', { ...draft, isActive: true });

      await state.update('instructor-2', { ...draft, isActive: false });

      expect(state.failure()).toBeNull();
    });
  });

  describe('schedule, offers and photo', () => {
    it('saves the schedule and refreshes the instructor', async () => {
      await state.load();

      await state.saveSchedule('instructor-1', {
        windows: [{ weekday: 'friday', startHour: 14, endHour: 18 }],
        daysOff: ['2026-12-25'],
      });

      expect(state.byId('instructor-1')).toMatchObject({
        windows: [{ weekday: 'friday', startHour: 14, endHour: 18 }],
        daysOff: ['2026-12-25'],
      });
    });

    it('reports an overlapping schedule in its section', async () => {
      await state.load();

      await state.saveSchedule('instructor-1', {
        windows: [
          { weekday: 'friday', startHour: 14, endHour: 18 },
          { weekday: 'friday', startHour: 17, endHour: 19 },
        ],
        daysOff: [],
      });

      expect(state.failure()).toMatchObject({ section: 'schedule', code: 'OVERLAPPING_WINDOWS' });
    });

    it('saves the offers', async () => {
      await state.load();

      await state.saveOffers('instructor-1', [
        { id: 'offer-1', kind: 'individual', price: 90000, capacity: 1, isActive: true },
      ]);

      expect(state.byId('instructor-1')?.offers).toHaveLength(1);
      expect(state.byId('instructor-1')?.offers[0].price).toBe(90000);
    });

    it('reports a rejected offer list in its section', async () => {
      await state.load();
      instructors.rejection = 'INVALID_CAPACITY';

      await state.saveOffers('instructor-1', []);

      expect(state.failure()).toEqual({ section: 'offers', code: 'INVALID_CAPACITY', missing: [] });
    });

    it('uploads a photo and shows the new one', async () => {
      await state.load();

      expect(
        await state.uploadPhoto('instructor-1', new File(['x'], 'a.png', { type: 'image/png' })),
      ).toBe(true);

      expect(state.byId('instructor-1')?.photo?.id).toMatch(/^new-photo-/);
    });

    it('reports a photo rejected by the client in the photo section', async () => {
      await state.load();

      await state.uploadPhoto('instructor-1', new File(['x'], 'a.gif', { type: 'image/gif' }));

      expect(state.failure()).toEqual({ section: 'photo', code: 'IMAGE_INVALID', missing: [] });
    });

    it('reports a storage outage of the API', async () => {
      await state.load();
      instructors.rejection = 'IMAGE_STORE_UNAVAILABLE';

      await state.uploadPhoto('instructor-1', new File(['x'], 'a.png', { type: 'image/png' }));

      expect(state.failure()?.code).toBe('IMAGE_STORE_UNAVAILABLE');
    });

    it('reports an unknown code when the repository breaks', async () => {
      await state.load();
      instructors.isDown = true;

      await state.saveOffers('instructor-1', []);

      expect(state.failure()?.code).toBe('UNKNOWN');
    });

    it('clears the failure on demand', async () => {
      await state.create({ ...draft, name: '' });

      state.clearFailure();

      expect(state.failure()).toBeNull();
    });
  });
});
