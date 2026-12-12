import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DynamicRate } from '../../domain/dynamic-rate';
import { FULL_DAY } from '../../domain/rate-span';
import { aRate } from '../../testing/a-rate';
import { provideDynamicRatesTesting } from '../../testing/provide-dynamic-rates-testing';
import { SpecificDatesCard } from './specific-dates-card';

describe('SpecificDatesCard', () => {
  let fixture: ComponentFixture<SpecificDatesCard>;
  let element: HTMLElement;

  const christmasEve = aRate({
    target: { kind: 'date', date: '2026-12-24' },
    span: { kind: 'time_range', from: '18:00', to: '22:00' },
    pricePerHour: 120000,
  });
  const newYear = aRate({
    target: { kind: 'date', date: '2026-12-31' },
    span: FULL_DAY,
    pricePerHour: 150000,
  });
  const mondayRate = aRate();

  const rows = (): string[] =>
    Array.from(element.querySelectorAll('nz-table tbody tr.ant-table-row')).map((row) =>
      Array.from(row.querySelectorAll('td'))
        .slice(0, 3)
        .map((cell) => cell.textContent?.trim())
        .join(' | '),
    );

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function clickRemoveChristmasEve(): Promise<void> {
    element
      .querySelector<HTMLButtonElement>('button[aria-label^="Eliminar tarifa del 24 dic 2026"]')!
      .click();
    await settle();
  }

  async function render(rates: readonly DynamicRate[]): Promise<void> {
    TestBed.configureTestingModule({
      imports: [SpecificDatesCard],
      providers: [provideDynamicRatesTesting(rates)],
    });
    fixture = TestBed.createComponent(SpecificDatesCard);
    element = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('has the specific dates title', async () => {
    await render([]);

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe(
      'Fechas específicas',
    );
  });

  it('shows an empty message without date rates', async () => {
    await render([mondayRate]);

    expect(rows()).toEqual([]);
    expect(element.querySelector('nz-table')?.textContent).toContain(
      'Aún no hay tarifas para fechas específicas',
    );
  });

  it('lists only date rates sorted by date', async () => {
    await render([newYear, mondayRate, christmasEve]);

    expect(rows()).toEqual([
      'jue 24 dic 2026 | 18:00 – 22:00 | $ 120.000',
      'jue 31 dic 2026 | Todo el día | $ 150.000',
    ]);
  });

  it('asks for confirmation before removing a date rate', async () => {
    await render([christmasEve, newYear]);

    await clickRemoveChristmasEve();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar la tarifa del 24 dic 2026 18:00 – 22:00?',
    );
    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([christmasEve, newYear]);
  });

  it('removes a date rate from the shared state once confirmed', async () => {
    await render([christmasEve, newYear]);

    await clickRemoveChristmasEve();
    confirmDialogConfirmButton().click();
    await settle();

    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([newYear]);
  });

  it('keeps the date rate when the removal is cancelled', async () => {
    await render([christmasEve, newYear]);

    await clickRemoveChristmasEve();
    confirmDialogCancelButton().click();
    await settle();

    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([christmasEve, newYear]);
  });

  it('shows a skeleton while the data loads', async () => {
    await render([]);
    const loading = TestBed.inject(DynamicRatesState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
