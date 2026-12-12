import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NzRangePickerComponent } from 'ng-zorro-antd/date-picker';
import { NzSelectComponent } from 'ng-zorro-antd/select';
import { CashReportState } from '../../application/cash-report-state';
import { CashMovement } from '../../domain/cash-movement';
import { aMovement } from '../../testing/a-movement';
import { MOVEMENTS, waterBags } from '../../testing/fixtures';
import { provideCashReportTesting, TEST_TODAY } from '../../testing/provide-cash-report-testing';
import { MovementsCard } from './movements-card';

describe('MovementsCard', () => {
  let fixture: ComponentFixture<MovementsCard>;
  let element: HTMLElement;

  const state = (): CashReportState => TestBed.inject(CashReportState);
  const rowElements = (): HTMLElement[] =>
    Array.from(element.querySelectorAll<HTMLElement>('nz-table tbody tr.ant-table-row'));
  const concepts = (): string[] =>
    rowElements().map((row) => row.querySelector('.concept')?.textContent?.trim() ?? '');
  const rowOf = (concept: string): HTMLElement =>
    rowElements().find((row) => row.querySelector('.concept')?.textContent?.trim() === concept)!;
  const cells = (row: HTMLElement): string[] =>
    Array.from(row.querySelectorAll('td')).map(
      (cell) => cell.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  const selects = (): DebugElement[] =>
    fixture.debugElement.queryAll(By.directive(NzSelectComponent));

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(movements: readonly CashMovement[] = MOVEMENTS): Promise<void> {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [MovementsCard],
      providers: [provideCashReportTesting(movements)],
    });
    fixture = TestBed.createComponent(MovementsCard);
    element = fixture.nativeElement;
    await settle();
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the title and the table columns', async () => {
    await render();

    const headers = Array.from(element.querySelectorAll('thead th')).map((th) =>
      th.textContent?.trim(),
    );

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe('Movimientos');
    expect(headers).toEqual([
      'Fecha',
      'Concepto',
      'Categoría',
      'Forma de pago',
      'Monto',
      'Origen',
      '',
    ]);
  });

  it('lists the movements of the last 30 days, newest first', async () => {
    await render();

    expect(concepts()).toEqual([
      'Venta de bebidas',
      'Bolsas de agua',
      'Reserva Cancha 1 · Carlos Ruiz (pago total)',
      'Compra de hielo',
      'Pago a Laura Gómez',
    ]);
  });

  it('shows the date, category, payment method, signed amount and origin of a movement', async () => {
    await render();

    expect(cells(rowOf('Bolsas de agua')).slice(0, 6)).toEqual([
      '08 oct 2026',
      'Bolsas de agua',
      'Insumos',
      'Efectivo',
      '− $ 25.000',
      'Manual',
    ]);
    expect(cells(rowOf('Reserva Cancha 1 · Carlos Ruiz (pago total)')).slice(0, 6)).toEqual([
      '07 oct 2026',
      'Reserva Cancha 1 · Carlos Ruiz (pago total)',
      'Reservas',
      'Datáfono',
      '+ $ 80.000',
      'Reserva',
    ]);
  });

  it('colors incomes and expenses differently', async () => {
    await render();

    const amount = (concept: string) => rowOf(concept).querySelector('.amount')!;

    expect(amount('Venta de bebidas').classList.contains('amount--income')).toBe(true);
    expect(amount('Bolsas de agua').classList.contains('amount--expense')).toBe(true);
  });

  it('offers to void only the active manual movements', async () => {
    await render();

    const hasVoid = (concept: string) =>
      rowOf(concept).querySelector('button[aria-label^="Anular"]') !== null;

    expect(hasVoid('Bolsas de agua')).toBe(true);
    expect(hasVoid('Pago a Laura Gómez')).toBe(true);
    expect(hasVoid('Reserva Cancha 1 · Carlos Ruiz (pago total)')).toBe(false);
    expect(hasVoid('Compra de hielo')).toBe(false);
  });

  it('shows a voided movement struck through with its reason', async () => {
    await render();

    const row = rowOf('Compra de hielo');

    expect(row.classList.contains('row--voided')).toBe(true);
    expect(row.querySelector('.reason')?.textContent?.trim()).toBe('Motivo: Registrado dos veces');
    expect(cells(row).at(-1)).toBe('Anulado');
  });

  it('starts voiding a movement when Anular is clicked', async () => {
    await render();

    rowOf('Bolsas de agua')
      .querySelector<HTMLButtonElement>('button[aria-label="Anular Bolsas de agua"]')!
      .click();

    expect(state().voiding()).toEqual(waterBags);
  });

  it('shows the default period in the range picker', async () => {
    await render();

    const inputs = Array.from(element.querySelectorAll<HTMLInputElement>('nz-range-picker input'));

    expect(inputs.map((input) => input.value)).toEqual(['08/09/2026', '08/10/2026']);
  });

  it('filters by the text of the concept ignoring accents and case', async () => {
    await render();
    const search = element.querySelector<HTMLInputElement>('input[type="search"]')!;

    search.value = 'LAURA GOMEZ';
    search.dispatchEvent(new Event('input'));
    await settle();

    expect(concepts()).toEqual(['Pago a Laura Gómez']);
  });

  it('filters by type', async () => {
    await render();

    selects()[0].triggerEventHandler('ngModelChange', 'income');
    await settle();

    expect(concepts()).toEqual(['Venta de bebidas', 'Reserva Cancha 1 · Carlos Ruiz (pago total)']);
  });

  it('filters by payment method', async () => {
    await render();

    selects()[1].triggerEventHandler('ngModelChange', 'transfer');
    await settle();

    expect(concepts()).toEqual(['Pago a Laura Gómez']);
  });

  it('filters by category', async () => {
    await render();

    selects()[2].triggerEventHandler('ngModelChange', 'booking');
    await settle();

    expect(concepts()).toEqual(['Reserva Cancha 1 · Carlos Ruiz (pago total)']);
  });

  it('filters by date range', async () => {
    await render();

    fixture.debugElement
      .query(By.directive(NzRangePickerComponent))
      .triggerEventHandler('ngModelChange', [new Date(2026, 9, 5), new Date(2026, 9, 6)]);
    await settle();

    expect(concepts()).toEqual(['Compra de hielo', 'Pago a Laura Gómez']);
  });

  it('shows every movement, including the old ones, when the filters are cleared', async () => {
    await render();

    Array.from(element.querySelectorAll<HTMLButtonElement>('.filters button'))
      .find((button) => button.textContent?.trim() === 'Limpiar filtros')!
      .click();
    await settle();

    expect(concepts()).toContain('Arriendo de julio');
    expect(concepts()).toHaveLength(6);
  });

  it('shows a message when nothing matches', async () => {
    await render();

    state().updateFilter({ search: 'xyz' });
    await settle();

    expect(element.querySelector('nz-table tbody')?.textContent).toContain(
      'No hay movimientos para los filtros seleccionados',
    );
  });

  it('shows a page of eight movements at most', async () => {
    const many = Array.from({ length: 10 }, (_, index) =>
      aMovement({ id: `movement-${index + 1}`, concept: `Gasto ${index + 1}` }),
    );
    await render(many);

    expect(rowElements()).toHaveLength(8);
    expect(element.querySelector('.ant-pagination')).not.toBeNull();
  });

  it('shows a skeleton while the data loads', async () => {
    await render();
    const loading = TestBed.inject(CashReportState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
