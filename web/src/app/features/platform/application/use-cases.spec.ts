import { TestBed } from '@angular/core/testing';
import { PlatformRepository } from '../domain/platform-repository';
import { aBusiness, aDetail } from '../testing/a-business';
import { FakePlatformRepository } from '../testing/fake-platform-repository';
import { CreateBusiness } from './create-business';
import { ExtendTrial } from './extend-trial';
import { GetBusiness } from './get-business';
import { HideListing } from './hide-listing';
import { ListBusinesses } from './list-businesses';
import { ReactivateBusiness } from './reactivate-business';
import { RegisterManualPayment } from './register-manual-payment';
import { ShowListing } from './show-listing';
import { SuspendBusiness } from './suspend-business';

describe('platform use cases', () => {
  let repository: FakePlatformRepository;

  beforeEach(() => {
    repository = new FakePlatformRepository();
    TestBed.configureTestingModule({
      providers: [
        ListBusinesses,
        GetBusiness,
        CreateBusiness,
        ExtendTrial,
        SuspendBusiness,
        ReactivateBusiness,
        RegisterManualPayment,
        HideListing,
        ShowListing,
        { provide: PlatformRepository, useValue: repository },
      ],
    });
  });

  it('lists the businesses', async () => {
    repository.businesses = [aBusiness({ id: 'a' }), aBusiness({ id: 'b' })];

    const businesses = await TestBed.inject(ListBusinesses).execute();

    expect(businesses.map((business) => business.id)).toEqual(['a', 'b']);
  });

  it('gets the detail of a business', async () => {
    repository.details.set('b7', aDetail({ business: aBusiness({ id: 'b7' }) }));

    const detail = await TestBed.inject(GetBusiness).execute('b7');

    expect(detail.business.id).toBe('b7');
  });

  it('creates a business and returns its credentials', async () => {
    const newBusiness = { businessName: 'Nuevo', fullName: 'Ana', username: 'nuevo' };

    const credentials = await TestBed.inject(CreateBusiness).execute(newBusiness);

    expect(repository.created).toEqual([newBusiness]);
    expect(credentials.temporaryPassword).toBe('Temp-1234');
  });

  it('fails creating a business when the username is taken', async () => {
    repository.rejection = 'USERNAME_TAKEN';

    await expect(
      TestBed.inject(CreateBusiness).execute({ businessName: 'N', fullName: 'A', username: 'u' }),
    ).rejects.toMatchObject({ code: 'USERNAME_TAKEN' });
  });

  it('extends the trial by the given days', async () => {
    await TestBed.inject(ExtendTrial).execute('b1', 15);

    expect(repository.extensions).toEqual([{ id: 'b1', days: 15 }]);
  });

  it('suspends a business', async () => {
    const detail = await TestBed.inject(SuspendBusiness).execute('b1');

    expect(repository.suspensions).toEqual(['b1']);
    expect(detail.business.status).toBe('suspended');
  });

  it('reactivates a business', async () => {
    const detail = await TestBed.inject(ReactivateBusiness).execute('b1');

    expect(repository.reactivations).toEqual(['b1']);
    expect(detail.business.status).toBe('active');
  });

  it('hides the listing of a business', async () => {
    const detail = await TestBed.inject(HideListing).execute('b1');

    expect(repository.hidings).toEqual(['b1']);
    expect(detail.business.listing).toBe('hidden');
  });

  it('shows the listing of a business', async () => {
    const detail = await TestBed.inject(ShowListing).execute('b1');

    expect(repository.showings).toEqual(['b1']);
    expect(detail.business.listing).toBe('published');
  });

  it('fails hiding a listing the API refuses', async () => {
    repository.rejection = 'PLATFORM_ONLY';

    await expect(TestBed.inject(HideListing).execute('b1')).rejects.toMatchObject({
      code: 'PLATFORM_ONLY',
    });
  });

  it('registers a manual payment', async () => {
    const payment = { amount: 129900, note: 'Transferencia' };

    const detail = await TestBed.inject(RegisterManualPayment).execute('b1', payment);

    expect(repository.payments).toEqual([{ id: 'b1', payment }]);
    expect(detail.business.access).toBe('paid');
  });

  it('fails registering a payment the API refuses', async () => {
    repository.rejection = 'SUBSCRIPTION_NOT_RENEWABLE';

    await expect(
      TestBed.inject(RegisterManualPayment).execute('b1', { amount: null, note: null }),
    ).rejects.toMatchObject({ code: 'SUBSCRIPTION_NOT_RENEWABLE' });
  });
});
