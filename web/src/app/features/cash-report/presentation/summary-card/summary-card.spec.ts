import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CashReportState } from '../../application/cash-report-state';
import { MOVEMENTS } from '../../testing/fixtures';
import { provideCashReportTesting, TEST_TODAY } from '../../testing/provide-cash-report-testing';
import { SummaryCard } from './summary-card';

describe('SummaryCard', () => {
  let fixture: ComponentFixture<SummaryCard>;
  let element: HTMLElement;

  const tiles = (): string[] =>
    Array.from(element.querySelectorAll('.tile')).map((tile) =>
      Array.from(tile.querySelectorAll('span'))
        .map((span) => span.textContent?.trim())
        .join(' '),
    );
  const methods = (): string[] =>
    Array.from(element.querySelectorAll('.method')).map((method) =>
      Array.from(method.querySelectorAll('span'))
        .map((span) => span.textContent?.trim())
        .join(' '),
    );

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [SummaryCard],
      providers: [provideCashReportTesting(MOVEMENTS)],
    });
    fixture = TestBed.createComponent(SummaryCard);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the period summary title', () => {
    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe(
      'Resumen del periodo',
    );
  });

  it('shows the incomes, expenses and balance of the filtered period without voided movements', () => {
    expect(tiles()).toEqual(['Ingresos $ 145.000', 'Egresos $ 475.000', 'Balance − $ 330.000']);
  });

  it('shows the net amount of every payment method', () => {
    expect(methods()).toEqual([
      'Efectivo $ 40.000',
      'Datáfono $ 80.000',
      'Transferencia − $ 450.000',
      'Otro $ 0',
    ]);
  });

  it('colors a negative balance as an expense and a positive one as an income', async () => {
    const balance = (): Element => element.querySelectorAll('.tile')[2];
    expect(balance().classList.contains('tile--expense')).toBe(true);

    TestBed.inject(CashReportState).register({
      date: '2026-10-08',
      concept: 'Venta grande',
      type: 'income',
      category: 'sales',
      method: 'cash',
      amount: 1000000,
    });
    await settle();

    expect(balance().classList.contains('tile--income')).toBe(true);
    expect(tiles()[2]).toBe('Balance $ 670.000');
  });

  it('follows the filter', async () => {
    TestBed.inject(CashReportState).updateFilter({ type: 'income' });
    await settle();

    expect(tiles()).toEqual(['Ingresos $ 145.000', 'Egresos $ 0', 'Balance $ 145.000']);
  });

  it('shows zeros when no movement matches', async () => {
    TestBed.inject(CashReportState).updateFilter({ search: 'xyz' });
    await settle();

    expect(tiles()).toEqual(['Ingresos $ 0', 'Egresos $ 0', 'Balance $ 0']);
  });

  it('shows a skeleton while the data loads', async () => {
    const loading = TestBed.inject(CashReportState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
