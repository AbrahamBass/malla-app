import { TestBed } from '@angular/core/testing';
import { Session } from '../../../core/session/session';
import { aSession } from '../../../core/session/testing';
import { SubscriptionNotice } from '../../../core/subscription-notice';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aBlockedSubscription, aPaidSubscription, aSubscription } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { SubscriptionState } from './subscription-state';

describe('SubscriptionState', () => {
  let repository: FakeSubscriptionRepository;
  let state: SubscriptionState;

  beforeEach(() => {
    sessionStorage.clear();
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [
        { provide: SubscriptionRepository, useValue: repository },
        { provide: SubscriptionNotice, useExisting: SubscriptionState },
      ],
    });
    TestBed.inject(Session).start(aSession());
    state = TestBed.inject(SubscriptionState);
  });

  afterEach(() => sessionStorage.clear());

  it('has no subscription before the first refresh', () => {
    expect(state.subscription()).toBeNull();
    expect(state.notice()).toBeNull();
    expect(state.isBlocked()).toBe(false);
  });

  it('is loading until the status resolves', async () => {
    const refreshing = state.refresh();

    expect(state.isLoading()).toBe(true);
    await refreshing;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the loaded subscription', async () => {
    repository.subscription = aPaidSubscription();

    await state.refresh();

    expect(state.subscription()?.access).toBe('paid');
    expect(state.hasFailed()).toBe(false);
  });

  it('exposes a notice when the trial is about to end', async () => {
    repository.subscription = aSubscription({ daysLeft: 4 });

    await state.refresh();

    expect(state.notice()).toMatchObject({ kind: 'trial_ending', daysLeft: 4 });
  });

  it('exposes no notice for a healthy subscription', async () => {
    repository.subscription = aPaidSubscription();

    await state.refresh();

    expect(state.notice()).toBeNull();
  });

  it('knows when access is blocked', async () => {
    repository.subscription = aBlockedSubscription();

    await state.refresh();

    expect(state.isBlocked()).toBe(true);
  });

  it('reports a failure and keeps the previous subscription when the API is down', async () => {
    await state.refresh();
    repository.isDown = true;

    await state.refresh();

    expect(state.hasFailed()).toBe(true);
    expect(state.isLoading()).toBe(false);
    expect(state.subscription()?.access).toBe('trial');
  });

  it('clears the failure after a successful refresh', async () => {
    repository.isDown = true;
    await state.refresh();
    repository.isDown = false;

    await state.refresh();

    expect(state.hasFailed()).toBe(false);
  });

  it('replaces the subscription when a new one is applied', async () => {
    await state.refresh();

    state.apply(aPaidSubscription());

    expect(state.subscription()?.access).toBe('paid');
  });

  it('forgets the subscription when the user signs out', async () => {
    await state.refresh();

    TestBed.inject(Session).end();
    TestBed.tick();

    expect(state.subscription()).toBeNull();
  });
});
