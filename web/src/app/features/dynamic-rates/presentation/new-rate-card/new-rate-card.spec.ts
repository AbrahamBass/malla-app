import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NzDatePickerComponent } from 'ng-zorro-antd/date-picker';
import { NzInputNumberComponent } from 'ng-zorro-antd/input-number';
import { TimeField } from '../../../../shared/ui/time-field/time-field';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DynamicRate } from '../../domain/dynamic-rate';
import { FULL_DAY } from '../../domain/rate-span';
import { aRate } from '../../testing/a-rate';
import { provideDynamicRatesTesting } from '../../testing/provide-dynamic-rates-testing';
import { NewRateCard } from './new-rate-card';

describe('NewRateCard', () => {
  let fixture: ComponentFixture<NewRateCard>;
  let element: HTMLElement;

  const checkbox = (text: string): HTMLInputElement =>
    Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-checkbox]'))
      .find((label) => label.textContent?.trim() === text)!
      .querySelector('input')!;
  const addButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button.ant-btn-primary')!;
  const alerts = (): string[] =>
    Array.from(element.querySelectorAll('[role="alert"]')).map(
      (alert) => alert.textContent?.trim() ?? '',
    );
  const timeFields = (): TimeField[] =>
    fixture.debugElement
      .queryAll(By.directive(TimeField))
      .map((field: DebugElement) => field.componentInstance);
  const state = (): DynamicRatesState => TestBed.inject(DynamicRatesState);

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(rates: readonly DynamicRate[] = []): Promise<void> {
    TestBed.configureTestingModule({
      imports: [NewRateCard],
      providers: [provideDynamicRatesTesting(rates)],
    });
    fixture = TestBed.createComponent(NewRateCard);
    element = fixture.nativeElement;
    await settle();
  }

  async function toggle(text: string): Promise<void> {
    checkbox(text).click();
    await settle();
  }

  async function typePrice(price: number | null): Promise<void> {
    fixture.debugElement
      .query(By.directive(NzInputNumberComponent))
      .triggerEventHandler('ngModelChange', price);
    await settle();
  }

  async function pickDate(date: Date): Promise<void> {
    fixture.debugElement
      .query(By.directive(NzDatePickerComponent))
      .triggerEventHandler('ngModelChange', date);
    await settle();
  }

  it('starts in weekday mode with the seven weekdays and no date picker', async () => {
    await render();

    const labels = Array.from(element.querySelectorAll('.weekdays label')).map((label) =>
      label.textContent?.trim(),
    );

    expect(labels).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
    expect(element.querySelector('nz-date-picker')).toBeNull();
  });

  it('switches to a single date when the specific date option is checked', async () => {
    await render();

    await toggle('Aplicar solo a una fecha específica');

    expect(element.querySelector('nz-date-picker')).not.toBeNull();
    expect(element.querySelector('.weekdays')).toBeNull();
  });

  it('applies to the whole day by default', async () => {
    await render();

    expect(checkbox('Todo el día').checked).toBe(true);
    expect(element.querySelector('.range')).toBeNull();
  });

  it('shows the time range when the whole day is unchecked', async () => {
    await render();

    await toggle('Todo el día');

    expect(element.querySelector('.range')).not.toBeNull();
  });

  it('cannot add until a weekday and a price are chosen', async () => {
    await render();
    expect(addButton().disabled).toBe(true);

    await toggle('Lun');
    expect(addButton().disabled).toBe(true);

    await typePrice(90000);
    expect(addButton().disabled).toBe(false);
  });

  it('cannot add with a price of zero', async () => {
    await render();
    await toggle('Lun');

    await typePrice(0);

    expect(addButton().disabled).toBe(true);
  });

  it('adds one rate per selected weekday and resets the form', async () => {
    await render();
    await toggle('Lun');
    await toggle('Mié');
    await typePrice(90000);

    addButton().click();
    await settle();

    expect(state().rates()).toEqual([
      { target: { kind: 'weekday', weekday: 'monday' }, span: FULL_DAY, pricePerHour: 90000 },
      { target: { kind: 'weekday', weekday: 'wednesday' }, span: FULL_DAY, pricePerHour: 90000 },
    ]);
    expect(checkbox('Lun').checked).toBe(false);
    expect(addButton().disabled).toBe(true);
  });

  it('adds a time range rate', async () => {
    await render();
    await toggle('Vie');
    await toggle('Todo el día');
    await typePrice(100000);

    addButton().click();
    await settle();

    expect(state().rates()).toEqual([
      {
        target: { kind: 'weekday', weekday: 'friday' },
        span: { kind: 'time_range', from: '20:00', to: '22:00' },
        pricePerHour: 100000,
      },
    ]);
  });

  it('shows an error and cannot add when the range ends before it starts', async () => {
    await render();
    await toggle('Lun');
    await toggle('Todo el día');
    await typePrice(90000);

    timeFields()[0].value.set('23:00');
    await settle();

    expect(alerts()).toEqual(['La hora de fin debe ser posterior a la de inicio']);
    expect(addButton().disabled).toBe(true);
  });

  it('adds a rate for a specific date', async () => {
    await render();
    await toggle('Aplicar solo a una fecha específica');
    await pickDate(new Date(2030, 0, 5));
    await typePrice(120000);

    addButton().click();
    await settle();

    expect(state().rates()).toEqual([
      { target: { kind: 'date', date: '2030-01-05' }, span: FULL_DAY, pricePerHour: 120000 },
    ]);
  });

  it('cannot add a specific date rate without a date', async () => {
    await render();
    await toggle('Aplicar solo a una fecha específica');

    await typePrice(120000);

    expect(addButton().disabled).toBe(true);
  });

  it('reports the existing rate that overlaps and blocks adding', async () => {
    await render([
      aRate({
        span: { kind: 'time_range', from: '18:00', to: '22:00' },
        pricePerHour: 90000,
      }),
    ]);
    await toggle('Lun');
    await toggle('Todo el día');
    await typePrice(100000);

    timeFields()[0].value.set('20:00');
    timeFields()[1].value.set('23:00');
    await settle();

    expect(alerts()).toEqual(['Se cruza con una tarifa existente: Lunes 18:00 – 22:00 ($ 90.000)']);
    expect(addButton().disabled).toBe(true);
  });

  it('allows a range that only touches an existing one', async () => {
    await render([aRate({ span: { kind: 'time_range', from: '18:00', to: '20:00' } })]);
    await toggle('Lun');
    await toggle('Todo el día');
    await typePrice(100000);

    await settle();

    expect(alerts()).toEqual([]);
    expect(addButton().disabled).toBe(false);
  });

  it('does not report conflicts of other weekdays', async () => {
    await render([aRate()]);

    await toggle('Mar');

    expect(alerts()).toEqual([]);
  });
});
