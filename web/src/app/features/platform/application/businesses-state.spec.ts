import { TestBed } from '@angular/core/testing';
import { PlatformRepository } from '../domain/platform-repository';
import { aBlockedBusiness, aBusiness, aPaidBusiness, someCredentials } from '../testing/a-business';
import { FakePlatformRepository } from '../testing/fake-platform-repository';
import { BusinessesState } from './businesses-state';
import { CreateBusiness } from './create-business';
import { ListBusinesses } from './list-businesses';

describe('BusinessesState', () => {
  const newBusiness = { businessName: 'Nuevo', fullName: 'Ana', username: 'nuevo' };
  let repository: FakePlatformRepository;
  let state: BusinessesState;

  beforeEach(() => {
    repository = new FakePlatformRepository();
    repository.businesses = [
      aBusiness({ id: 'a', name: 'Alfa' }),
      aPaidBusiness({ id: 'b', name: 'Beta' }),
      aBlockedBusiness({ id: 'c', name: 'Gamma' }),
    ];
    TestBed.configureTestingModule({
      providers: [
        BusinessesState,
        ListBusinesses,
        CreateBusiness,
        { provide: PlatformRepository, useValue: repository },
      ],
    });
    state = TestBed.inject(BusinessesState);
  });

  it('starts empty and idle', () => {
    expect(state.items()).toEqual([]);
    expect(state.isLoading()).toBe(false);
    expect(state.hasFailed()).toBe(false);
  });

  it('is loading until the businesses arrive', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the loaded businesses', async () => {
    await state.load();

    expect(state.items()).toHaveLength(3);
    expect(state.filtered()).toHaveLength(3);
  });

  it('reports a failure when the API is down', async () => {
    repository.isDown = true;

    await state.load();

    expect(state.hasFailed()).toBe(true);
    expect(state.isLoading()).toBe(false);
  });

  it('clears the failure after a successful load', async () => {
    repository.isDown = true;
    await state.load();
    repository.isDown = false;

    await state.load();

    expect(state.hasFailed()).toBe(false);
  });

  it('filters by the text searched', async () => {
    await state.load();

    state.search('bet');

    expect(state.filtered().map((business) => business.id)).toEqual(['b']);
  });

  it('filters by the quick filter', async () => {
    await state.load();

    state.filterBy('blocked');

    expect(state.filtered().map((business) => business.id)).toEqual(['c']);
  });

  it('combines the search with the quick filter', async () => {
    await state.load();

    state.filterBy('blocked');
    state.search('alf');

    expect(state.filtered()).toEqual([]);
  });

  it('keeps the credentials of a created business and reloads the list', async () => {
    await state.load();
    const before = repository.listCalls;

    const isCreated = await state.create(newBusiness);

    expect(isCreated).toBe(true);
    expect(state.credentials()).toEqual(someCredentials());
    expect(repository.listCalls).toBe(before + 1);
    expect(state.isCreating()).toBe(false);
  });

  it('is creating until the API answers', async () => {
    const creating = state.create(newBusiness);

    expect(state.isCreating()).toBe(true);
    await creating;
    expect(state.isCreating()).toBe(false);
  });

  it('reports the code when the username is taken', async () => {
    repository.rejection = 'USERNAME_TAKEN';

    const isCreated = await state.create(newBusiness);

    expect(isCreated).toBe(false);
    expect(state.failure()).toBe('USERNAME_TAKEN');
    expect(state.credentials()).toBeNull();
  });

  it('reports an unknown failure when the API is down while creating', async () => {
    repository.isDown = true;

    await state.create(newBusiness);

    expect(state.failure()).toBe('UNKNOWN');
  });

  it('forgets the credentials once dismissed', async () => {
    await state.create(newBusiness);

    state.dismissCredentials();

    expect(state.credentials()).toBeNull();
  });

  it('clears the creation failure on demand', async () => {
    repository.rejection = 'USERNAME_TAKEN';
    await state.create(newBusiness);

    state.clearFailure();

    expect(state.failure()).toBeNull();
  });
});
