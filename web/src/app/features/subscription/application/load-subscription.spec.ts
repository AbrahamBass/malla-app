import { TestBed } from '@angular/core/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aBlockedSubscription } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { LoadSubscription } from './load-subscription';

describe('LoadSubscription', () => {
  let repository: FakeSubscriptionRepository;
  let useCase: LoadSubscription;

  beforeEach(() => {
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: SubscriptionRepository, useValue: repository }],
    });
    useCase = TestBed.inject(LoadSubscription);
  });

  it('returns the subscription of the repository', async () => {
    repository.subscription = aBlockedSubscription();

    expect(await useCase.execute()).toEqual(aBlockedSubscription());
  });

  it('fails when the repository is down', async () => {
    repository.isDown = true;

    await expect(useCase.execute()).rejects.toThrow('down');
  });
});
