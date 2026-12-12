import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { WeeklyScheduleState } from '../../application/weekly-schedule-state';
import { provideAvailabilityTesting } from '../../testing/provide-availability-testing';
import { TimeField } from '../../../../shared/ui/time-field/time-field';
import { WeeklyScheduleCard } from './weekly-schedule-card';

describe('WeeklyScheduleCard', () => {
  let fixture: ComponentFixture<WeeklyScheduleCard>;
  let element: HTMLElement;

  const days = (): HTMLElement[] => Array.from(element.querySelectorAll('.day'));
  const dayNamed = (name: string): HTMLElement =>
    days().find((day) => day.querySelector('.day__name')?.textContent?.trim() === name)!;
  const timeFields = (day: HTMLElement): TimeField[] =>
    fixture.debugElement
      .queryAll(By.directive(TimeField))
      .filter((field: DebugElement) => day.contains(field.nativeElement))
      .map((field: DebugElement) => field.componentInstance);
  const switchOf = (day: HTMLElement): HTMLButtonElement =>
    day.querySelector<HTMLButtonElement>('button.ant-switch')!;
  const isDayOn = (day: HTMLElement): boolean =>
    switchOf(day).classList.contains('ant-switch-checked');
  const saveButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button.ant-btn-primary')!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeeklyScheduleCard],
      providers: [provideAvailabilityTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(WeeklyScheduleCard);
    element = fixture.nativeElement;
    await settle();
  });

  it('lists the seven days from Monday to Sunday', () => {
    const names = days().map((day) => day.querySelector('.day__name')?.textContent?.trim());

    expect(names).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ]);
  });

  it('starts with Monday to Saturday active and Sunday closed', () => {
    expect(days().map(isDayOn)).toEqual([true, true, true, true, true, true, false]);
  });

  it('shows the default maximum days ahead', () => {
    expect(element.querySelector<HTMLInputElement>('#max-days-ahead')?.value).toBe('5');
  });

  it('disables the time pickers of a day that is switched off', async () => {
    const monday = dayNamed('Lunes');
    switchOf(monday).click();
    await settle();

    const inputs = Array.from(monday.querySelectorAll('nz-time-picker input'));
    expect(inputs.every((input) => (input as HTMLInputElement).disabled)).toBe(true);
  });

  it('replicates a day to all the other days', async () => {
    switchOf(dayNamed('Lunes')).click();
    await settle();

    element
      .querySelector<HTMLButtonElement>('button[aria-label="Replicar Lunes a los demás días"]')!
      .click();
    await settle();

    expect(days().map(isDayOn)).toEqual([false, false, false, false, false, false, false]);
  });

  it('replicates the hours of a day', async () => {
    const [opensAt] = timeFields(dayNamed('Lunes'));
    opensAt.value.set('10:30');
    await settle();

    element
      .querySelector<HTMLButtonElement>('button[aria-label="Replicar Lunes a los demás días"]')!
      .click();
    await settle();

    expect(timeFields(dayNamed('Domingo'))[0].value()).toBe('10:30');
  });

  it('shows an error and blocks saving when closing is not after opening', async () => {
    const monday = dayNamed('Lunes');
    const [, closesAt] = timeFields(monday);
    closesAt.value.set('07:00');
    await settle();

    expect(monday.querySelector('[role="alert"]')?.textContent).toContain(
      'La hora de cierre debe ser posterior a la de apertura',
    );
    expect(saveButton().disabled).toBe(true);
  });

  it('ignores an invalid range on a closed day', async () => {
    const sunday = dayNamed('Domingo');
    const [, closesAt] = timeFields(sunday);
    closesAt.value.set('07:00');
    await settle();

    expect(sunday.querySelector('[role="alert"]')).toBeNull();
    expect(saveButton().disabled).toBe(false);
  });

  it('blocks saving when the maximum days ahead is empty', async () => {
    const input = element.querySelector<HTMLInputElement>('#max-days-ahead')!;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await settle();

    expect(saveButton().disabled).toBe(true);
  });

  it('shows a skeleton while the data loads', async () => {
    const loading = TestBed.inject(WeeklyScheduleState).load();
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();

    await loading;
    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).toBeNull();
  });
});
