import { TestBed } from '@angular/core/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { aCharge } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { StartCharge } from './start-charge';

describe('StartCharge', () => {
  let repository: FakeSubscriptionRepository;
  let useCase: StartCharge;

  beforeEach(() => {
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: SubscriptionRepository, useValue: repository }],
    });
    useCase = TestBed.inject(StartCharge);
  });

  it('returns the charge issued by the repository', async () => {
    repository.chargeToIssue = aCharge({ amount: 99000 });

    expect((await useCase.execute()).amount).toBe(99000);
  });

  it('fails with the code of the rejection', async () => {
    repository.rejection = 'SUBSCRIPTION_NOT_RENEWABLE';

    await expect(useCase.execute()).rejects.toMatchObject({
      code: 'SUBSCRIPTION_NOT_RENEWABLE',
    });
  });
});
