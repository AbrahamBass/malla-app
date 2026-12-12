import { TestBed } from '@angular/core/testing';
import { DaySchedule } from '../../../shared/domain/day-schedule';
import { AvailabilityRepository } from '../domain/availability-repository';
import { FakeAvailabilityRepository } from '../testing/fake-availability-repository';
import { INITIAL_WEEK_SCHEDULE } from './initial-week';
import { WeeklyScheduleState } from './weekly-schedule-state';

const week: readonly DaySchedule[] = [
  { weekday: 'monday', isActive: true, opensAt: '08:00', closesAt: '22:00' },
  { weekday: 'tuesday', isActive: false, opensAt: '09:00', closesAt: '18:00' },
];

describe('WeeklyScheduleState', () => {
  let state: WeeklyScheduleState;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: INITIAL_WEEK_SCHEDULE, useValue: week }],
    });
    state = TestBed.inject(WeeklyScheduleState);
  });

  it('starts with the given week', () => {
    expect(state.week()).toEqual(week);
  });

  it('starts with the default week when none is given', () => {
    TestBed.resetTestingModule();

    const days = TestBed.inject(WeeklyScheduleState).week();

    expect(days).toHaveLength(7);
    expect(days.filter((day) => day.isActive)).toHaveLength(6);
  });

  it('changes whether a day is active', () => {
    state.setActive('tuesday', true);

    expect(state.week()[1].isActive).toBe(true);
    expect(state.week()[0]).toEqual(week[0]);
  });

  it('changes the opening and closing times of a day', () => {
    state.setOpensAt('monday', '10:00');
    state.setClosesAt('monday', '20:00');

    expect(state.week()[0]).toMatchObject({ opensAt: '10:00', closesAt: '20:00' });
  });

  it('replicates a day to the others', () => {
    state.replicate('tuesday');

    expect(state.week().every((day) => !day.isActive && day.opensAt === '09:00')).toBe(true);
  });

  it('does not mutate the initial week', () => {
    state.setActive('monday', false);

    expect(week[0].isActive).toBe(true);
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the schedule resolves', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: AvailabilityRepository, useValue: new FakeAvailabilityRepository() }],
    });
    const loadingState = TestBed.inject(WeeklyScheduleState);

    const loading = loadingState.load();

    expect(loadingState.isLoading()).toBe(true);
    await loading;
    expect(loadingState.isLoading()).toBe(false);
  });
});
