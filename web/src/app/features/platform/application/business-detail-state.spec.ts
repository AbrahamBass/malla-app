import { TestBed } from '@angular/core/testing';
import { PlatformRepository } from '../domain/platform-repository';
import { aBusiness, aDetail } from '../testing/a-business';
import { FakePlatformRepository } from '../testing/fake-platform-repository';
import { BusinessDetailState } from './business-detail-state';
import { ExtendTrial } from './extend-trial';
import { GetBusiness } from './get-business';
import { HideListing } from './hide-listing';
import { ReactivateBusiness } from './reactivate-business';
import { RegisterManualPayment } from './register-manual-payment';
import { ShowListing } from './show-listing';
import { SuspendBusiness } from './suspend-business';

describe('BusinessDetailState', () => {
  let repository: FakePlatformRepository;
  let state: BusinessDetailState;

  beforeEach(() => {
    repository = new FakePlatformRepository();
    repository.details.set('b1', aDetail({ business: aBusiness({ id: 'b1' }) }));
    TestBed.configureTestingModule({
      providers: [
        BusinessDetailState,
        GetBusiness,
        ExtendTrial,
        SuspendBusiness,
        ReactivateBusiness,
        RegisterManualPayment,
        HideListing,
        ShowListing,
        { provide: PlatformRepository, useValue: repository },
      ],
    });
    state = TestBed.inject(BusinessDetailState);
  });

  it('has no detail before loading', () => {
    expect(state.detail()).toBeNull();
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the detail arrives', async () => {
    const loading = state.load('b1');

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the loaded detail', async () => {
    await state.load('b1');

    expect(state.detail()?.business.id).toBe('b1');
  });

  it('reports a failure and no detail when the API is down', async () => {
    repository.isDown = true;

    await state.load('b1');

    expect(state.hasFailed()).toBe(true);
    expect(state.detail()).toBeNull();
  });

  it('forgets the previous business when another one loads', async () => {
    await state.load('b1');
    repository.isDown = true;

    await state.load('b2');

    expect(state.detail()).toBeNull();
  });

  it('refuses to act before a business is loaded', async () => {
    expect(await state.suspend()).toBe(false);
    expect(repository.suspensions).toEqual([]);
  });

  it('extends the trial and keeps the answer', async () => {
    await state.load('b1');

    const isDone = await state.extendTrial(15);

    expect(isDone).toBe(true);
    expect(repository.extensions).toEqual([{ id: 'b1', days: 15 }]);
  });

  it('suspends and shows the new state', async () => {
    await state.load('b1');

    await state.suspend();

    expect(state.detail()?.business.status).toBe('suspended');
  });

  it('reactivates and shows the new state', async () => {
    await state.load('b1');
    await state.suspend();

    await state.reactivate();

    expect(state.detail()?.business.status).toBe('active');
  });

  it('hides the listing and shows the new state', async () => {
    await state.load('b1');

    await state.hideListing();

    expect(repository.hidings).toEqual(['b1']);
    expect(state.detail()?.business.listing).toBe('hidden');
  });

  it('shows the listing again and shows the new state', async () => {
    await state.load('b1');
    await state.hideListing();

    await state.showListing();

    expect(repository.showings).toEqual(['b1']);
    expect(state.detail()?.business.listing).toBe('published');
  });

  it('keeps the listing and reports the code when hiding is refused', async () => {
    await state.load('b1');
    repository.rejection = 'PLATFORM_ONLY';

    const isDone = await state.hideListing();

    expect(isDone).toBe(false);
    expect(state.failure()).toBe('PLATFORM_ONLY');
    expect(state.detail()?.business.listing).toBe('not_published');
  });

  it('records a manual payment and shows the new state', async () => {
    await state.load('b1');

    await state.recordPayment({ amount: null, note: 'Efectivo' });

    expect(repository.payments[0].payment.note).toBe('Efectivo');
    expect(state.detail()?.business.access).toBe('paid');
  });

  it('is working until the change ends', async () => {
    await state.load('b1');

    const working = state.suspend();

    expect(state.isWorking()).toBe(true);
    await working;
    expect(state.isWorking()).toBe(false);
  });

  it('reports the code and keeps the detail when a change is refused', async () => {
    await state.load('b1');
    repository.rejection = 'NOT_ACTIVE';

    const isDone = await state.suspend();

    expect(isDone).toBe(false);
    expect(state.failure()).toBe('NOT_ACTIVE');
    expect(state.detail()?.business.status).toBe('active');
  });

  it('reports an unknown failure when the API is down during a change', async () => {
    await state.load('b1');
    repository.isDown = true;

    await state.suspend();

    expect(state.failure()).toBe('UNKNOWN');
  });

  it('clears the failure on the next change and on demand', async () => {
    await state.load('b1');
    repository.rejection = 'NOT_ACTIVE';
    await state.suspend();
    state.clearFailure();
    expect(state.failure()).toBeNull();

    repository.rejection = null;
    await state.suspend();

    expect(state.failure()).toBeNull();
  });
});
