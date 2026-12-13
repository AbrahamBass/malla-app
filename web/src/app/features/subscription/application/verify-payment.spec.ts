import { TestBed } from '@angular/core/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aPaidSubscription } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { VerifyPayment } from './verify-payment';

describe('VerifyPayment', () => {
  let repository: FakeSubscriptionRepository;
  let useCase: VerifyPayment;

  beforeEach(() => {
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: SubscriptionRepository, useValue: repository }],
    });
    useCase = TestBed.inject(VerifyPayment);
  });

  it('returns the subscription once the payment is applied', async () => {
    repository.paidSubscription = aPaidSubscription();

    expect((await useCase.execute()).access).toBe('paid');
  });

  it('returns the unchanged subscription when nothing was paid', async () => {
    expect((await useCase.execute()).access).toBe('trial');
    expect(repository.verifyCalls).toBe(1);
  });

  it('fails with the code of the rejection', async () => {
    repository.rejection = 'PAYMENT_PROVIDER_ERROR';

    await expect(useCase.execute()).rejects.toMatchObject({ code: 'PAYMENT_PROVIDER_ERROR' });
  });
});
