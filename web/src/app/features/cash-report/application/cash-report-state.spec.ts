import { TestBed } from '@angular/core/testing';
import { CashMovement } from '../domain/cash-movement';
import { InvalidMovementError } from '../domain/invalid-movement-error';
import { MovementNotVoidableError } from '../domain/movement-not-voidable-error';
import { aBookingIncome, aMovement } from '../testing/a-movement';
import { TEST_TODAY } from '../testing/provide-cash-report-testing';
import { CashReportState } from './cash-report-state';
import { INITIAL_MOVEMENTS } from './initial-movements';
import { MovementRepository } from '../domain/movement-repository';
import { FakeMovementRepository } from '../testing/fake-movement-repository';

describe('CashReportState', () => {
  let state: CashReportState;

  const booking = aBookingIncome({ id: 'movement-1', date: '2026-10-07', amount: 100000 });
  const expense = aMovement({ id: 'movement-2', date: '2026-10-08', amount: 30000 });
  const old = aMovement({ id: 'movement-3', date: '2026-08-01', amount: 10000 });

  function create(movements: readonly CashMovement[]): void {
    TestBed.configureTestingModule({
      providers: [
        CashReportState,
        { provide: INITIAL_MOVEMENTS, useValue: movements },
        { provide: MovementRepository, useValue: new FakeMovementRepository(movements) },
      ],
    });
    state = TestBed.inject(CashReportState);
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    create([booking, expense, old]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads only the movements of the filtered period', async () => {
    await state.load();

    expect(state.movements().map((movement) => movement.id)).toEqual(['movement-2', 'movement-1']);
  });

  it('returns to the first page when the filter changes', () => {
    state.goToPage(2);

    state.updateFilter({ type: 'income' });

    expect(state.page()).toBe(1);
  });

  it('starts filtering the last 30 days up to today', () => {
    expect(state.filter()).toMatchObject({ from: '2026-09-08', to: '2026-10-08' });
  });

  it('lists the filtered movements newest first', () => {
    expect(state.filtered().map((movement) => movement.id)).toEqual(['movement-2', 'movement-1']);
  });

  it('summarizes only the filtered movements', () => {
    expect(state.summary()).toMatchObject({ income: 100000, expense: 30000, balance: 70000 });
  });

  it('shows every movement when the filter is cleared', () => {
    state.clearFilter();

    expect(state.filtered()).toHaveLength(3);
    expect(state.summary().expense).toBe(40000);
  });

  it('updates the summary when the filter changes', () => {
    state.updateFilter({ type: 'expense' });

    expect(state.summary()).toMatchObject({ income: 0, expense: 30000 });
  });

  it('registers a manual movement dated up to today', () => {
    state.register({
      date: '2026-10-08',
      concept: 'Hielo',
      type: 'expense',
      category: 'supplies',
      method: 'cash',
      amount: 12000,
    });

    const created = state.movements().at(-1);

    expect(created).toMatchObject({ id: 'movement-4', source: 'manual', status: 'active' });
    expect(state.summary().expense).toBe(42000);
    expect(state.filtered()[0].id).toBe('movement-4');
  });

  it('keeps its movements when a registration is invalid', () => {
    const before = state.movements();

    expect(() =>
      state.register({
        date: '2026-10-09',
        concept: 'Hielo',
        type: 'expense',
        category: 'supplies',
        method: 'cash',
        amount: 12000,
      }),
    ).toThrow(InvalidMovementError);

    expect(state.movements()).toBe(before);
  });

  it('voids a manual movement and leaves it out of the summary', () => {
    state.startVoiding(expense);
    expect(state.voiding()).toBe(expense);

    state.void('movement-2', 'Error de monto');

    expect(state.movements().find((movement) => movement.id === 'movement-2')).toMatchObject({
      status: 'voided',
      voidReason: 'Error de monto',
    });
    expect(state.summary().expense).toBe(0);
    expect(state.voiding()).toBeNull();
  });

  it('does not void a movement that comes from a booking', () => {
    expect(() => state.void('movement-1', 'Error')).toThrow(MovementNotVoidableError);
  });

  it('cancels the voiding', () => {
    state.startVoiding(expense);

    state.cancelVoiding();

    expect(state.voiding()).toBeNull();
  });

  it('is not loading before the first load', () => {
    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the first load resolves', async () => {
    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('does not show the loading state when the filter reloads the list', async () => {
    await state.load();

    state.updateFilter({ type: 'income' });

    expect(state.isLoading()).toBe(false);
  });
});
