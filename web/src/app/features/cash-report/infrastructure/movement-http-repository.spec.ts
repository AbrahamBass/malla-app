import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EMPTY_FILTER } from '../domain/movement-filter';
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
    const page = repository.list({ filter: EMPTY_FILTER, page: 1 });

    server
      .expectOne((request) => request.url === '/api/cash-movements')
      .flush({
        items: [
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
        ],
        total: 1,
        totals: [],
      });

    expect((await page).movements[0]).toMatchObject({
      status: 'voided',
      category: 'other_expense',
      method: 'card_terminal',
    });
  });

  it('maps the class category from the API', async () => {
    const page = repository.list({ filter: EMPTY_FILTER, page: 1 });

    server
      .expectOne((request) => request.url === '/api/cash-movements')
      .flush({
        items: [
          {
            id: '2',
            date: '2026-10-08',
            concept: 'Pago QR de clase',
            type: 'income',
            category: 'class',
            method: 'qr',
            amount: 40000,
            source: 'booking',
            voidReason: null,
          },
        ],
        total: 1,
        totals: [],
      });

    expect((await page).movements[0]).toMatchObject({ category: 'class', method: 'transfer' });
  });

  it('filters the movements by the class category', () => {
    repository.list({ filter: { ...EMPTY_FILTER, category: 'class' }, page: 1 });

    const { request } = server.expectOne((candidate) => candidate.url === '/api/cash-movements');

    expect(request.params.toString()).toBe('category=class&page=1&pageSize=8');
  });

  it('asks for one page of the filtered movements', () => {
    repository.list({ filter: { ...EMPTY_FILTER, category: 'other_income' }, page: 3 });

    const { request } = server.expectOne((candidate) => candidate.url === '/api/cash-movements');

    expect(request.params.toString()).toBe('category=otherIncome&page=3&pageSize=8');
  });

  it('adds QR income to the transfers of the summary', async () => {
    const page = repository.list({ filter: EMPTY_FILTER, page: 1 });

    server
      .expectOne((request) => request.url === '/api/cash-movements')
      .flush({
        items: [],
        total: 2,
        totals: [
          { type: 'income', method: 'qr', total: 300 },
          { type: 'income', method: 'transfer', total: 200 },
        ],
      });

    expect((await page).summary.byMethod.transfer).toBe(500);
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
