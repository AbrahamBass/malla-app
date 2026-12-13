import { TestBed } from '@angular/core/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { anInvoice } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { LoadInvoices } from './load-invoices';

describe('LoadInvoices', () => {
  let repository: FakeSubscriptionRepository;
  let useCase: LoadInvoices;

  beforeEach(() => {
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: SubscriptionRepository, useValue: repository }],
    });
    useCase = TestBed.inject(LoadInvoices);
  });

  it('returns the invoices in the order of the repository', async () => {
    repository.invoiceList = [anInvoice({ id: 'b' }), anInvoice({ id: 'a' })];

    const invoices = await useCase.execute();

    expect(invoices.map((invoice) => invoice.id)).toEqual(['b', 'a']);
  });

  it('returns nothing when there are no invoices', async () => {
    expect(await useCase.execute()).toEqual([]);
  });
});
