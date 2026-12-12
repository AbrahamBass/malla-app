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
import { DayRatesCard } from './day-rates-card';

describe('DayRatesCard', () => {
  let fixture: ComponentFixture<DayRatesCard>;
  let element: HTMLElement;

  const morning = aRate({
    span: { kind: 'time_range', from: '06:00', to: '12:00' },
    pricePerHour: 50000,
  });
  const evening = aRate({
    span: { kind: 'time_range', from: '20:00', to: '22:00' },
    pricePerHour: 90000,
  });
  const tuesday = aRate({ target: { kind: 'weekday', weekday: 'tuesday' } });

  const items = (): string[] =>
    Array.from(element.querySelectorAll('.rate')).map(
      (item) => item.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  const segments = (): HTMLElement[] =>
    Array.from(element.querySelectorAll<HTMLElement>('.timeline__segment'));

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function clickRemoveMorning(): Promise<void> {
    element
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Eliminar tarifa del Lunes 06:00 – 12:00"]',
      )!
      .click();
    await settle();
  }

  async function render(rates: readonly DynamicRate[]): Promise<void> {
    TestBed.configureTestingModule({
      imports: [DayRatesCard],
      providers: [provideDynamicRatesTesting(rates)],
    });
    fixture = TestBed.createComponent(DayRatesCard);
    fixture.componentRef.setInput('weekday', 'monday');
    element = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('uses the weekday name as the card title', async () => {
    await render([]);

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe('Lunes');
  });

  it('shows the empty state when the day has no rates', async () => {
    await render([tuesday]);

    expect(element.querySelector('.empty')?.textContent).toContain('Sin tarifas dinámicas');
    expect(items()).toEqual([]);
    expect(segments()).toEqual([]);
  });

  it('lists only the rates of its weekday in time order', async () => {
    await render([evening, tuesday, morning]);

    expect(items()).toEqual([
      expect.stringContaining('06:00 – 12:00'),
      expect.stringContaining('20:00 – 22:00'),
    ]);
    expect(items()[0]).toContain('$ 50.000');
    expect(items()[1]).toContain('$ 90.000');
  });

  it('describes a full day rate', async () => {
    await render([aRate({ span: FULL_DAY })]);

    expect(items()[0]).toContain('Todo el día');
  });

  it('positions a timeline segment over the hours of the rate', async () => {
    await render([morning]);

    const [segment] = segments();

    expect(segment.style.left).toBe('25%');
    expect(segment.style.width).toBe('25%');
  });

  it('fills the whole timeline for a full day rate', async () => {
    await render([aRate({ span: FULL_DAY })]);

    const [segment] = segments();

    expect(segment.style.left).toBe('0%');
    expect(segment.style.width).toBe('100%');
  });

  it('hides the timeline from assistive technology', async () => {
    await render([morning]);

    expect(element.querySelector('.timeline')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('asks for confirmation before removing a rate', async () => {
    await render([morning, evening]);

    await clickRemoveMorning();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar la tarifa del Lunes 06:00 – 12:00?',
    );
    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([morning, evening]);
  });

  it('removes a rate from the shared state once confirmed', async () => {
    await render([morning, evening]);

    await clickRemoveMorning();
    confirmDialogConfirmButton().click();
    await settle();

    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([evening]);
  });

  it('keeps the rate when the removal is cancelled', async () => {
    await render([morning, evening]);

    await clickRemoveMorning();
    confirmDialogCancelButton().click();
    await settle();

    expect(TestBed.inject(DynamicRatesState).rates()).toEqual([morning, evening]);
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
