import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ExceptionsState } from '../../application/exceptions-state';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { provideAvailabilityTesting } from '../../testing/provide-availability-testing';
import { TimeField } from '../../../../shared/ui/time-field/time-field';
import { ExceptionsCard } from './exceptions-card';

const EMPTY_SELECTION_TEXT = 'Selecciona uno o más días en el calendario';

describe('ExceptionsCard', () => {
  let fixture: ComponentFixture<ExceptionsCard>;
  let element: HTMLElement;

  const cell = (day: number): HTMLElement =>
    Array.from(element.querySelectorAll<HTMLElement>('td.ant-picker-cell-in-view')).find(
      (td) => td.querySelector('.day')?.textContent?.trim() === String(day),
    )!;
  const selectionText = (): string =>
    element.querySelector('.selection')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const fullDayCheckbox = (): HTMLInputElement =>
    element.querySelector<HTMLInputElement>('label[nz-checkbox] input')!;
  const addButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('.block button.ant-btn-primary')!;
  const tableRows = (): HTMLElement[] =>
    Array.from(element.querySelectorAll<HTMLElement>('nz-table tbody tr'));
  const deleteButtons = (): HTMLButtonElement[] =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('nz-table tbody button'));
  const rows = (): string[] =>
    tableRows().map((row) =>
      Array.from(row.querySelectorAll('td'))
        .slice(0, 2)
        .map((td) => td.textContent?.trim())
        .join(' | '),
    );
  const timeFields = (): TimeField[] =>
    fixture.debugElement
      .queryAll(By.directive(TimeField))
      .map((field: DebugElement) => field.componentInstance);

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function confirmDeletion(): Promise<void> {
    deleteButtons()[0].click();
    await settle();
    confirmDialogConfirmButton().click();
    await vi.waitFor(() => expect(document.body.querySelector('.ant-modal')).toBeNull());
    await settle();
  }

  async function select(...days: number[]): Promise<void> {
    for (const day of days) {
      cell(day).click();
      await settle();
    }
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 15, 10, 0));
    await TestBed.configureTestingModule({
      imports: [ExceptionsCard],
      providers: [provideAvailabilityTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(ExceptionsCard);
    element = fixture.nativeElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks to select days when nothing is selected', () => {
    expect(selectionText()).toBe(EMPTY_SELECTION_TEXT);
  });

  it('selects several days and shows how many', async () => {
    await select(20, 21);

    expect(selectionText()).toContain('2 días seleccionados');
    expect(element.querySelectorAll('.day--selected').length).toBe(2);
  });

  it('uses the singular for one selected day', async () => {
    await select(20);

    expect(selectionText()).toContain('1 día seleccionado');
  });

  it('unselects a day when it is clicked again', async () => {
    await select(20, 21, 21);

    expect(selectionText()).toContain('1 día seleccionado');
  });

  it('does not select days in the past', async () => {
    await select(10);

    expect(selectionText()).toBe(EMPTY_SELECTION_TEXT);
  });

  it('clears the whole selection', async () => {
    await select(20, 21);

    element.querySelector<HTMLButtonElement>('.selection button')!.click();
    await settle();

    expect(selectionText()).toBe(EMPTY_SELECTION_TEXT);
  });

  it('marks the days that already have an exception', () => {
    expect(element.querySelectorAll('.day--exception').length).toBe(2);
  });

  it('blocks the whole day by default and hides the time range', () => {
    expect(fullDayCheckbox().checked).toBe(true);
    expect(element.querySelector('.block__range')).toBeNull();
  });

  it('shows the time range when the whole day is not blocked', async () => {
    fullDayCheckbox().click();
    await settle();

    expect(element.querySelector('.block__range')).not.toBeNull();
  });

  it('disables adding while no day is selected', () => {
    expect(addButton().disabled).toBe(true);
  });

  it('adds a full day exception for every selected day and clears the selection', async () => {
    await select(20, 21);

    addButton().click();
    await settle();

    expect(rows()).toEqual([
      expect.stringContaining('18 oct 2026 | Todo el día'),
      expect.stringContaining('20 oct 2026 | Todo el día'),
      expect.stringContaining('21 oct 2026 | Todo el día'),
      expect.stringContaining('22 oct 2026 | 14:00 – 16:00'),
    ]);
    expect(selectionText()).toBe(EMPTY_SELECTION_TEXT);
  });

  it('adds a time range exception for the selected days', async () => {
    await select(20);
    fullDayCheckbox().click();
    await settle();

    addButton().click();
    await settle();

    expect(rows()).toContainEqual(expect.stringContaining('20 oct 2026 | 14:00 – 16:00'));
  });

  it('goes back to blocking the whole day after adding', async () => {
    await select(20);
    fullDayCheckbox().click();
    await settle();

    addButton().click();
    await settle();

    expect(fullDayCheckbox().checked).toBe(true);
  });

  it('shows an error and disables adding when the range ends before it starts', async () => {
    await select(20);
    fullDayCheckbox().click();
    await settle();
    const [from] = timeFields();
    from.value.set('17:00');
    await settle();

    expect(element.querySelector('.block__error')?.textContent).toContain(
      'La hora de fin debe ser posterior a la de inicio',
    );
    expect(addButton().disabled).toBe(true);
  });

  it('asks for confirmation before deleting an exception', async () => {
    deleteButtons()[0].click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      '¿Eliminar la excepción del 18 oct 2026?',
    );
    expect(rows()).toHaveLength(2);
  });

  it('keeps the exception when the deletion is cancelled', async () => {
    deleteButtons()[0].click();
    await settle();

    confirmDialogCancelButton().click();
    await settle();

    expect(rows()).toHaveLength(2);
  });

  it('deletes an exception once confirmed', async () => {
    await confirmDeletion();

    expect(rows()).toEqual([expect.stringContaining('22 oct 2026 | 14:00 – 16:00')]);
  });

  it('shows an empty message when there are no exceptions', async () => {
    await confirmDeletion();
    await confirmDeletion();

    expect(element.querySelector('nz-table tbody')?.textContent).toContain(
      'Aún no hay excepciones',
    );
  });

  it('shows a skeleton while the data loads', async () => {
    const loading = TestBed.inject(ExceptionsState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
