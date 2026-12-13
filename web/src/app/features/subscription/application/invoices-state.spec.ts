import { TestBed } from '@angular/core/testing';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { anInvoice } from '../testing/a-subscription';
import { FakeSubscriptionRepository } from '../testing/fake-subscription-repository';
import { InvoicesState } from './invoices-state';

describe('InvoicesState', () => {
  let repository: FakeSubscriptionRepository;
  let state: InvoicesState;

  beforeEach(() => {
    repository = new FakeSubscriptionRepository();
    TestBed.configureTestingModule({
      providers: [InvoicesState, { provide: SubscriptionRepository, useValue: repository }],
    });
    state = TestBed.inject(InvoicesState);
  });

  it('starts empty and idle', () => {
    expect(state.items()).toEqual([]);
    expect(state.isLoading()).toBe(false);
    expect(state.hasFailed()).toBe(false);
  });

  it('is loading until the invoices arrive', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the loaded invoices', async () => {
    repository.invoiceList = [anInvoice({ id: 'a' }), anInvoice({ id: 'b' })];

    await state.load();

    expect(state.items().map((invoice) => invoice.id)).toEqual(['a', 'b']);
  });

  it('reports a failure when the API is down', async () => {
    repository.isDown = true;

    await state.load();

    expect(state.hasFailed()).toBe(true);
    expect(state.items()).toEqual([]);
  });
});
