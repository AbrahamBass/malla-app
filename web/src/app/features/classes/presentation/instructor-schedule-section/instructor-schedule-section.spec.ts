import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { anInstructor } from '../../testing/builders';
import {
  buttonLabelled,
  buttonWithText,
  chooseOptionOf,
  pickDate,
  selectedLabelOf,
  selectLabelled,
  stubScrolling,
} from '../../testing/dom-helpers';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorEditor } from '../instructor-editor/instructor-editor';

describe('InstructorScheduleSection', () => {
  let fixture: ComponentFixture<InstructorEditor>;
  let instructors: FakeInstructorRepository;

  const section = (): HTMLElement =>
    document.body.querySelector('app-instructor-schedule-section')!;
  const text = (): string => section().textContent?.replace(/\s+/g, ' ') ?? '';
  const saveButton = (): HTMLButtonElement => buttonWithText(section(), 'Guardar horario')!;
  const dayRows = (): HTMLElement[] => Array.from(section().querySelectorAll('.day'));
  const dayRow = (name: string): HTMLElement =>
    dayRows().find((row) => row.querySelector('.day__name')?.textContent?.trim() === name)!;
  const windowCount = (name: string): number => dayRow(name).querySelectorAll('.window').length;
  const issues = (): string[] =>
    Array.from(section().querySelectorAll('.day__issue')).map(
      (issue) => issue.textContent?.trim() ?? '',
    );
  const dayOffNames = (): string[] =>
    Array.from(section().querySelectorAll('.day-off span')).map(
      (day) => day.textContent?.trim() ?? '',
    );

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  async function open(instructor: Instructor = anInstructor()): Promise<void> {
    instructors = new FakeInstructorRepository([instructor]);
    TestBed.configureTestingModule({
      imports: [InstructorEditor],
      providers: provideClassesTesting({ ...createClassesFakes(), instructors }),
    });
    await TestBed.inject(InstructorsState).load();
    fixture = TestBed.createComponent(InstructorEditor);
    fixture.componentRef.setInput('instructorId', instructor.id);
    await settle();
  }

  async function addWindow(day: string): Promise<void> {
    buttonLabelled(section(), `Agregar franja el ${day}`)?.click();
    await settle();
  }

  beforeEach(() => stubScrolling());

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('lists the seven weekdays from Monday to Sunday', async () => {
    await open();

    expect(dayRows().map((row) => row.querySelector('.day__name')?.textContent?.trim())).toEqual([
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
    ]);
  });

  it('shows the saved windows in 12-hour labels', async () => {
    await open();

    expect(windowCount('Lunes')).toBe(1);
    expect(windowCount('Martes')).toBe(0);
    expect(selectedLabelOf(selectLabelled('Desde, Lunes franja 1'))).toBe('8 AM');
    expect(selectedLabelOf(selectLabelled('Hasta, Lunes franja 1'))).toBe('12 PM');
  });

  it('adds a window after the last one of the day', async () => {
    await open();

    await addWindow('Lunes');

    expect(windowCount('Lunes')).toBe(2);
    expect(selectedLabelOf(selectLabelled('Desde, Lunes franja 2'))).toBe('12 PM');
    expect(selectedLabelOf(selectLabelled('Hasta, Lunes franja 2'))).toBe('2 PM');
  });

  it('allows several windows in a day and none in the others', async () => {
    await open();

    await addWindow('Martes');
    await addWindow('Martes');

    expect(windowCount('Martes')).toBe(2);
    expect(windowCount('Miércoles')).toBe(0);
  });

  it('removes a window', async () => {
    await open();

    buttonLabelled(section(), 'Quitar franja 1 del Lunes')?.click();
    await settle();

    expect(windowCount('Lunes')).toBe(0);
  });

  it('changes the hours of a window', async () => {
    await open();

    await chooseOptionOf(selectLabelled('Desde, Lunes franja 1'), '6 AM', settle);

    expect(selectedLabelOf(selectLabelled('Desde, Lunes franja 1'))).toBe('6 AM');
    expect(issues()).toEqual([]);
  });

  it('warns about an inverted range and blocks saving', async () => {
    await open();

    await chooseOptionOf(selectLabelled('Hasta, Lunes franja 1'), '7 AM', settle);

    expect(issues()).toEqual(['La hora de inicio debe ser menor que la hora de fin.']);
    expect(saveButton().disabled).toBe(true);
  });

  it('warns about overlapping windows and blocks saving', async () => {
    await open();
    await addWindow('Lunes');

    await chooseOptionOf(selectLabelled('Desde, Lunes franja 2'), '7 AM', settle);

    expect(issues()).toEqual(['Hay franjas que se cruzan en un mismo día.']);
    expect(saveButton().disabled).toBe(true);
  });

  it('allows windows that only touch each other', async () => {
    await open();
    await addWindow('Lunes');

    expect(issues()).toEqual([]);
    expect(saveButton().disabled).toBe(false);
  });

  it('saves every window and the days off with PUT', async () => {
    await open();
    await addWindow('Viernes');

    saveButton().click();
    await settle();

    expect(instructors.schedules).toEqual([
      {
        id: 'instructor-1',
        schedule: {
          windows: [
            { weekday: 'monday', startHour: 8, endHour: 12 },
            { weekday: 'friday', startHour: 8, endHour: 10 },
          ],
          daysOff: [],
        },
      },
    ]);
  });

  it('explains a schedule refused by the API', async () => {
    await open();
    instructors.rejection = 'OVERLAPPING_WINDOWS';

    saveButton().click();
    await settle();

    expect(text()).toContain('Hay franjas que se cruzan en un mismo día.');
  });

  describe('days off', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 9, 8, 10));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('says when there are none', async () => {
      await open();

      expect(text()).toContain('Sin días libres.');
    });

    it('lists the saved days off', async () => {
      await open(anInstructor({ daysOff: ['2026-12-25', '2027-01-01'] }));

      expect(dayOffNames()).toEqual(['25 de diciembre de 2026', '1 de enero de 2027']);
    });

    it('adds a day off picked in the calendar and saves it', async () => {
      await open();

      await pickDate('instructor-day-off', '2026-10-15', settle);
      saveButton().click();
      await settle();

      expect(dayOffNames()).toEqual(['15 de octubre de 2026']);
      expect(instructors.schedules[0].schedule.daysOff).toEqual(['2026-10-15']);
    });

    it('does not allow a day off in the past', async () => {
      await open();
      document.body
        .querySelector<HTMLElement>('#instructor-day-off')
        ?.closest<HTMLElement>('nz-date-picker')
        ?.click();
      await settle();

      const yesterday = document.body.querySelector('td[title="07/10/2026"]');
      const tomorrow = document.body.querySelector('td[title="09/10/2026"]');

      expect(yesterday?.classList.contains('ant-picker-cell-disabled')).toBe(true);
      expect(tomorrow?.classList.contains('ant-picker-cell-disabled')).toBe(false);
    });

    it('removes a day off', async () => {
      await open(anInstructor({ daysOff: ['2026-12-25'] }));

      buttonLabelled(section(), 'Quitar el día libre 25 de diciembre de 2026')?.click();
      await settle();
      saveButton().click();
      await settle();

      expect(dayOffNames()).toEqual([]);
      expect(instructors.schedules[0].schedule.daysOff).toEqual([]);
    });
  });
});
