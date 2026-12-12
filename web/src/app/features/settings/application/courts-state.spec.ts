import { TestBed } from '@angular/core/testing';
import { CourtRepository } from '../domain/court-repository';
import { createSettingsFakes } from '../testing/provide-settings-testing';
import { CourtsState } from './courts-state';

describe('CourtsState', () => {
  let state: CourtsState;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CourtsState,
        { provide: CourtRepository, useValue: createSettingsFakes().courts },
      ],
    });
    state = TestBed.inject(CourtsState);
  });

  it('lists the courts once loaded', async () => {
    await state.load();

    expect(state.items().map((court) => court.name)).toEqual(['Cancha 1']);
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the list resolves', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('does not show the loading state when it removes a court', async () => {
    await state.load();

    const removing = state.remove('c1');

    expect(state.isLoading()).toBe(false);
    await removing;
  });
});
