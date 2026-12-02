import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MovementHttpRepository } from './movement-http-repository';

describe('MovementHttpRepository', () => {
  let repository: MovementHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MovementHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(MovementHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('maps a movement with a reason to a voided one', async () => {
    const movements = repository.list({ from: null, to: null });

    server.expectOne('/api/cash-movements').flush([
      {
        id: '1',
        date: '2026-10-08',
        concept: 'Hielo',
        type: 'expense',
        category: 'otherExpense',
        method: 'cardTerminal',
        amount: 100,
        source: 'manual',
        voidReason: 'Duplicado',
      },
    ]);

    expect((await movements)[0]).toMatchObject({
      status: 'voided',
      category: 'other_expense',
      method: 'card_terminal',
    });
  });

  it('registers a movement with the API names and an idempotency key', () => {
    repository.register({
      date: '2026-10-08',
      concept: 'Bebidas',
      type: 'income',
      category: 'other_income',
      method: 'transfer',
      amount: 100,
    });

    const { request } = server.expectOne('/api/cash-movements');

    expect(request.body).toMatchObject({ category: 'otherIncome', method: 'transfer' });
    expect(request.headers.has('Idempotency-Key')).toBe(true);
  });
});
