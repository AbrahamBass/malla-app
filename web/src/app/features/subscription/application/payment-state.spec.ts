import { TestBed } from '@angular/core/testing';
import { Session } from '../../../core/session/session';
import { aSession } from '../../../core/session/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aCharge, aPaidSubscription } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { PaymentState, POLL_INTERVAL_MS } from './payment-state';
import { SubscriptionState } from './subscription-state';

describe('PaymentState', () => {
  let repository: FakeSubscriptionRepository;
  let subscriptionState: SubscriptionState;
  let state: PaymentState;

  beforeEach(async () => {
    sessionStorage.clear();
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [PaymentState, { provide: SubscriptionRepository, useValue: repository }],
    });
    TestBed.inject(Session).start(aSession());
    subscriptionState = TestBed.inject(SubscriptionState);
    await subscriptionState.refresh();
    state = TestBed.inject(PaymentState);
  });

  afterEach(() => {
    state.stopPolling();
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('starts without a charge or an outcome', () => {
    expect(state.charge()).toBeNull();
    expect(state.outcome()).toBe('idle');
    expect(state.failure()).toBeNull();
  });

  it('is requesting until the charge arrives', async () => {
    const requesting = state.requestCharge();

    expect(state.isRequesting()).toBe(true);
    await requesting;
    expect(state.isRequesting()).toBe(false);
  });

  it('exposes the requested charge', async () => {
    repository.chargeToIssue = aCharge({ amount: 129900 });

    await state.requestCharge();

    expect(state.charge()?.amount).toBe(129900);
  });

  it('reports the code when the charge is refused', async () => {
    repository.rejection = 'SUBSCRIPTION_NOT_RENEWABLE';

    await state.requestCharge();

    expect(state.failure()).toBe('SUBSCRIPTION_NOT_RENEWABLE');
    expect(state.charge()).toBeNull();
  });

  it('reports an unknown failure when the charge crashes', async () => {
    repository.isDown = true;

    await state.requestCharge();

    expect(state.failure()).toBe('UNKNOWN');
  });

  it('is verifying until the verification resolves', async () => {
    const verifying = state.verify();

    expect(state.isVerifying()).toBe(true);
    await verifying;
    expect(state.isVerifying()).toBe(false);
  });

  it('is pending when the payment is not seen yet', async () => {
    await state.verify();

    expect(state.outcome()).toBe('pending');
  });

  it('is paid once the payment lands and publishes the new subscription', async () => {
    await state.requestCharge();
    repository.paidSubscription = aPaidSubscription();

    await state.verify();

    expect(state.outcome()).toBe('paid');
    expect(subscriptionState.subscription()?.access).toBe('paid');
    expect(state.charge()).toBeNull();
  });

  it('reports the code when the verification fails', async () => {
    repository.rejection = 'PAYMENT_PROVIDER_ERROR';

    await state.verify();

    expect(state.failure()).toBe('PAYMENT_PROVIDER_ERROR');
    expect(state.outcome()).toBe('idle');
    expect(state.isVerifying()).toBe(false);
  });

  describe('polling', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));

    it('verifies every 15 seconds', async () => {
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3);

      expect(repository.verifyCalls).toBe(3);
    });

    it('does not verify before the first interval', async () => {
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS - 1);

      expect(repository.verifyCalls).toBe(0);
    });

    it('stops once the payment lands', async () => {
      repository.paidSubscription = aPaidSubscription();
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 4);

      expect(repository.verifyCalls).toBe(1);
      expect(state.outcome()).toBe('paid');
    });

    it('does not show a pending outcome while polling quietly', async () => {
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);

      expect(state.outcome()).toBe('idle');
      expect(state.isVerifying()).toBe(false);
    });

    it('keeps polling after a failed verification without reporting it', async () => {
      repository.rejection = 'PAYMENT_PROVIDER_ERROR';
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);

      expect(repository.verifyCalls).toBe(2);
      expect(state.failure()).toBeNull();
    });

    it('stops when asked to', async () => {
      state.startPolling();

      state.stopPolling();
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);

      expect(repository.verifyCalls).toBe(0);
    });

    it('does not duplicate the timer when started twice', async () => {
      state.startPolling();
      state.startPolling();

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);

      expect(repository.verifyCalls).toBe(1);
    });

    it('stops when the state is destroyed', async () => {
      state.startPolling();

      TestBed.resetTestingModule();
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);

      expect(repository.verifyCalls).toBe(0);
    });
  });
});
