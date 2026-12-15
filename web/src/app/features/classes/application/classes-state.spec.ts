import { TestBed } from '@angular/core/testing';
import { FakeClassRepository } from '../testing/fake-class-repository';
import { createClassesFakes, provideClassesTesting } from '../testing/provide-classes-testing';
import { ClassesState } from './classes-state';

describe('ClassesState', () => {
  let classes: FakeClassRepository;
  let state: ClassesState;

  beforeEach(() => {
    const fakes = createClassesFakes();
    classes = fakes.classes;
    TestBed.configureTestingModule({ providers: provideClassesTesting(fakes) });
    state = TestBed.inject(ClassesState);
  });

  it('starts on the week of the initial date', () => {
    expect(state.selectedDate()).toBe('2026-10-08');
    expect(state.range()).toEqual({ from: '2026-10-05', to: '2026-10-11' });
    expect(state.isCurrentWeek()).toBe(true);
  });

  describe('load', () => {
    it('loads the sessions of the week grouped by day', async () => {
      await state.load();

      expect(classes.ranges).toEqual([{ from: '2026-10-05', to: '2026-10-11' }]);
      expect(state.days()).toHaveLength(1);
      expect(state.days()[0].date).toBe('2026-10-08');
    });

    it('is loading while the request is pending', async () => {
      const pending = state.load();

      expect(state.isLoading()).toBe(true);
      await pending;
      expect(state.isLoading()).toBe(false);
    });

    it('marks a failed load and recovers when retried', async () => {
      classes.isDown = true;
      await state.load();
      expect(state.hasFailed()).toBe(true);

      classes.isDown = false;
      await state.load();

      expect(state.hasFailed()).toBe(false);
      expect(state.sessions()).toHaveLength(1);
    });

    it('is empty when the week has no classes', async () => {
      await state.showNextWeek();

      expect(state.sessions()).toEqual([]);
      expect(state.days()).toEqual([]);
    });
  });

  describe('week navigation', () => {
    it('moves to the next week and loads it', async () => {
      await state.showNextWeek();

      expect(state.range()).toEqual({ from: '2026-10-12', to: '2026-10-18' });
      expect(state.isCurrentWeek()).toBe(false);
      expect(classes.ranges.at(-1)).toEqual({ from: '2026-10-12', to: '2026-10-18' });
    });

    it('moves to the previous week and loads it', async () => {
      await state.showPreviousWeek();

      expect(state.range()).toEqual({ from: '2026-09-28', to: '2026-10-04' });
      expect(classes.ranges.at(-1)).toEqual({ from: '2026-09-28', to: '2026-10-04' });
    });

    it('goes back to the current week', async () => {
      await state.showNextWeek();
      await state.showNextWeek();

      await state.showCurrentWeek();

      expect(state.range().from).toBe('2026-10-05');
      expect(state.isCurrentWeek()).toBe(true);
    });

    it('ignores a slow response of a week the user already left', async () => {
      const slow = state.load();
      await state.showNextWeek();
      await slow;

      expect(state.sessions()).toEqual([]);
    });
  });

  describe('cancelling', () => {
    it('cancels a seat and reloads the week', async () => {
      await state.load();

      expect(await state.cancelSeat('seat-1')).toBe(true);

      expect(classes.cancelledEnrollments).toEqual(['seat-1']);
      expect(state.sessions()[0].seats[0].status).toBe('cancelled');
    });

    it('cancels a whole class and reloads the week', async () => {
      await state.load();

      expect(await state.cancelSession('session-1')).toBe(true);

      expect(classes.cancelledSessions).toEqual(['session-1']);
      expect(state.sessions()[0].status).toBe('cancelled');
    });

    it('keeps the code of a rejected cancellation', async () => {
      await state.load();
      classes.rejection = 'UNKNOWN_CODE';

      expect(await state.cancelSeat('seat-1')).toBe(false);

      expect(state.failure()).toBe('UNKNOWN_CODE');
      expect(state.isChanging()).toBe(false);
    });

    it('reports an unknown code when the repository breaks', async () => {
      await state.load();
      classes.isDown = true;

      await state.cancelSession('session-1');

      expect(state.failure()).toBe('UNKNOWN');
    });

    it('clears the failure on demand', async () => {
      classes.rejection = 'X';
      await state.cancelSeat('seat-1');

      state.clearFailure();

      expect(state.failure()).toBeNull();
    });
  });
});
