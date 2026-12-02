import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NzDatePickerComponent } from 'ng-zorro-antd/date-picker';
import { NzInputNumberComponent } from 'ng-zorro-antd/input-number';
import { NzSelectComponent } from 'ng-zorro-antd/select';
import { CashReportState } from '../../application/cash-report-state';
import { provideCashReportTesting, TEST_TODAY } from '../../testing/provide-cash-report-testing';
import { NewMovementCard } from './new-movement-card';

describe('NewMovementCard', () => {
  let fixture: ComponentFixture<NewMovementCard>;
  let element: HTMLElement;

  const state = (): CashReportState => TestBed.inject(CashReportState);
  const registerButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button.ant-btn-primary')!;
  const radio = (text: string): HTMLInputElement =>
    Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-radio-button]'))
      .find((label) => label.textContent?.trim() === text)!
      .querySelector('input')!;
  const selects = () => fixture.debugElement.queryAll(By.directive(NzSelectComponent));

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function typeConcept(text: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>('#movement-concept')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  async function pickCategory(category: string | null): Promise<void> {
    selects()[0].triggerEventHandler('ngModelChange', category);
    await settle();
  }

  async function pickMethod(method: string): Promise<void> {
    selects()[1].triggerEventHandler('ngModelChange', method);
    await settle();
  }

  async function typeAmount(amount: number | null): Promise<void> {
    fixture.debugElement
      .query(By.directive(NzInputNumberComponent))
      .triggerEventHandler('ngModelChange', amount);
    await settle();
  }

  async function fillValidExpense(): Promise<void> {
    await typeConcept('Bolsas de agua');
    await pickCategory('supplies');
    await typeAmount(25000);
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_TODAY);
    TestBed.configureTestingModule({
      imports: [NewMovementCard],
      providers: [provideCashReportTesting()],
    });
    fixture = TestBed.createComponent(NewMovementCard);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has the title and every field', () => {
    const labels = Array.from(element.querySelectorAll('.field__label')).map((label) =>
      label.textContent?.trim(),
    );

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe(
      'Registrar movimiento',
    );
    expect(labels).toEqual([
      'Fecha',
      'Tipo de movimiento',
      'Concepto',
      'Categoría',
      'Forma de pago',
      'Monto',
    ]);
  });

  it('starts with today, an expense and cash', () => {
    expect(element.querySelector<HTMLInputElement>('#movement-date')?.value).toBe('08/10/2026');
    expect(radio('Egreso').checked).toBe(true);
    expect(radio('Ingreso').checked).toBe(false);
    expect(selects()[1].nativeElement.textContent).toContain('Efectivo');
  });

  it('cannot register an empty form', () => {
    expect(registerButton().disabled).toBe(true);
  });

  it('can register once the concept, category and amount are valid', async () => {
    await fillValidExpense();

    expect(registerButton().disabled).toBe(false);
  });

  it('cannot register without a concept', async () => {
    await pickCategory('supplies');
    await typeAmount(25000);
    await typeConcept('   ');

    expect(registerButton().disabled).toBe(true);
  });

  it('cannot register without a category', async () => {
    await typeConcept('Bolsas de agua');
    await typeAmount(25000);

    expect(registerButton().disabled).toBe(true);
  });

  it.each([0, null])('cannot register with the amount %s', async (amount) => {
    await typeConcept('Bolsas de agua');
    await pickCategory('supplies');
    await typeAmount(amount);

    expect(registerButton().disabled).toBe(true);
  });

  it('clears an expense category when the type changes to income', async () => {
    await fillValidExpense();

    radio('Ingreso').click();
    await settle();

    expect(registerButton().disabled).toBe(true);
  });

  it('keeps a category that fits the new type', async () => {
    radio('Ingreso').click();
    await settle();
    await typeConcept('Venta de bebidas');
    await pickCategory('sales');
    await typeAmount(65000);

    radio('Egreso').click();
    await settle();

    expect(registerButton().disabled).toBe(true);
    radio('Ingreso').click();
    await settle();
    await pickCategory('sales');
    expect(registerButton().disabled).toBe(false);
  });

  it('does not allow dates in the future', () => {
    const picker = fixture.debugElement.query(By.directive(NzDatePickerComponent));
    const isDisabled = picker.componentInstance.nzDisabledDate as (date: Date) => boolean;

    expect(isDisabled(new Date(2026, 9, 9))).toBe(true);
    expect(isDisabled(new Date(2026, 9, 8))).toBe(false);
    expect(isDisabled(new Date(2026, 8, 1))).toBe(false);
  });

  it('registers the movement with the chosen payment method and resets the form', async () => {
    await fillValidExpense();
    await pickMethod('transfer');

    registerButton().click();
    await settle();

    expect(state().movements()).toEqual([
      {
        id: 'movement-1',
        date: '2026-10-08',
        concept: 'Bolsas de agua',
        type: 'expense',
        category: 'supplies',
        method: 'transfer',
        amount: 25000,
        source: 'manual',
        status: 'active',
      },
    ]);
    expect(element.querySelector<HTMLInputElement>('#movement-concept')?.value).toBe('');
    expect(registerButton().disabled).toBe(true);
  });

  it('registers an income', async () => {
    radio('Ingreso').click();
    await settle();
    await typeConcept('Venta de bebidas');
    await pickCategory('other_income');
    await typeAmount(65000);

    registerButton().click();
    await settle();

    expect(state().movements()[0]).toMatchObject({ type: 'income', category: 'other_income' });
  });

  it('keeps the chosen type after registering', async () => {
    await fillValidExpense();

    registerButton().click();
    await settle();

    expect(radio('Egreso').checked).toBe(true);
  });
});
