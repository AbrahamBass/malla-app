import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { InstructorsState } from '../../application/instructors-state';
import { aSeat, aSession, anIncompleteInstructor } from '../../testing/builders';
import { buttonLabelled, buttonWithText } from '../../testing/dom-helpers';
import { FakeClassRepository } from '../../testing/fake-class-repository';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { ClassWeek } from './class-week';

describe('ClassWeek', () => {
  let fixture: ComponentFixture<ClassWeek>;
  let element: HTMLElement;
  let classes: FakeClassRepository;

  const text = (): string => element.textContent?.replace(/\s+/g, ' ') ?? '';
  const range = (): string => element.querySelector('.navigator__range')?.textContent?.trim() ?? '';
  const dayTitles = (): string[] =>
    Array.from(element.querySelectorAll('.day__title')).map((title) => title.textContent!.trim());
  const cards = (): HTMLElement[] => Array.from(element.querySelectorAll('app-class-session-card'));
  const alerts = (): string[] =>
    Array.from(element.querySelectorAll('[role="alert"], nz-alert')).map(
      (alert) => alert.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  async function render(): Promise<void> {
    await TestBed.inject(InstructorsState).load();
    fixture = TestBed.createComponent(ClassWeek);
    element = fixture.nativeElement;
    await settle();
  }

  function configure(fakes: ReturnType<typeof createClassesFakes>): void {
    classes = fakes.classes;
    TestBed.configureTestingModule({
      imports: [ClassWeek],
      providers: provideClassesTesting(fakes),
    });
  }

  beforeEach(() => configure(createClassesFakes()));

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  describe('loading the week', () => {
    it('shows a skeleton while the classes load', async () => {
      fixture = TestBed.createComponent(ClassWeek);
      element = fixture.nativeElement;
      fixture.detectChanges();

      expect(element.querySelector('nz-skeleton')).not.toBeNull();
      await settle();
      expect(element.querySelector('nz-skeleton')).toBeNull();
    });

    it('shows the range of the current week', async () => {
      await render();

      expect(range()).toBe('5 de octubre – 11 de octubre');
    });

    it('groups the sessions by day with the weekday in the title', async () => {
      await render();

      expect(dayTitles()).toEqual(['Jueves 8 de octubre']);
      expect(cards()).toHaveLength(1);
    });

    it('shows hours, instructor, court, kind, seats and status of a class', async () => {
      await render();

      const card = cards()[0].textContent!.replace(/\s+/g, ' ');
      expect(card).toContain('6 PM – 7 PM');
      expect(card).toContain('Individual');
      expect(card).toContain('Abierta');
      expect(card).toContain('Cupos 1/1');
      expect(card).toContain('Carlos Peña · Pádel 1');
    });

    it('shows each seat with its name, phone, status and payment', async () => {
      await render();

      const seat = element.querySelector('.seat')!.textContent!.replace(/\s+/g, ' ');
      expect(seat).toContain('Ana Torres');
      expect(seat).toContain('3001234567');
      expect(seat).toContain('Confirmado');
      expect(seat).toContain('$ 0 de $ 60.000');
    });

    it('shows how much a held seat paid of its price', async () => {
      TestBed.resetTestingModule();
      configure({
        instructors: new FakeInstructorRepository(),
        classes: new FakeClassRepository([
          aSession({ seats: [aSeat({ status: 'held', paid: 20000, seatPrice: 60000 })] }),
        ]),
      });
      await render();

      const seat = element.querySelector('.seat')!.textContent!.replace(/\s+/g, ' ');
      expect(seat).toContain('Reservado');
      expect(seat).toContain('$ 20.000 de $ 60.000');
    });

    it('says there are no classes this week', async () => {
      await render();

      buttonLabelled(element, 'Semana siguiente')?.click();
      await settle();

      expect(text()).toContain('No hay clases esta semana');
      expect(cards()).toHaveLength(0);
    });

    it('shows an error with a retry button when the classes cannot be loaded', async () => {
      classes.isDown = true;
      await render();

      expect(text()).toContain('No fue posible cargar las clases.');

      classes.isDown = false;
      buttonWithText(element, 'Reintentar')?.click();
      await settle();

      expect(text()).not.toContain('No fue posible cargar las clases.');
      expect(cards()).toHaveLength(1);
    });
  });

  describe('week navigator', () => {
    it('goes to the next week and back to the current one', async () => {
      await render();

      buttonLabelled(element, 'Semana siguiente')?.click();
      await settle();
      expect(range()).toBe('12 de octubre – 18 de octubre');
      expect(classes.ranges.at(-1)).toEqual({ from: '2026-10-12', to: '2026-10-18' });

      buttonWithText(element, 'Hoy')?.click();
      await settle();
      expect(range()).toBe('5 de octubre – 11 de octubre');
      expect(cards()).toHaveLength(1);
    });

    it('goes to the previous week', async () => {
      await render();

      buttonLabelled(element, 'Semana anterior')?.click();
      await settle();

      expect(range()).toBe('28 de septiembre – 4 de octubre');
      expect(classes.ranges.at(-1)).toEqual({ from: '2026-09-28', to: '2026-10-04' });
    });

    it('disables the today button while the current week is shown', async () => {
      await render();

      expect(buttonWithText(element, 'Hoy')?.disabled).toBe(true);

      buttonLabelled(element, 'Semana siguiente')?.click();
      await settle();

      expect(buttonWithText(element, 'Hoy')?.disabled).toBe(false);
    });
  });

  describe('cancelling a seat', () => {
    it('asks for confirmation and cancels the seat', async () => {
      await render();

      buttonLabelled(element, 'Cancelar cupo de Ana Torres')?.click();
      await settle();
      expect(document.body.querySelector('.confirm-dialog')?.textContent).toContain(
        '¿Cancelar el cupo de Ana Torres?',
      );
      confirmDialogConfirmButton().click();
      await settle();

      expect(classes.cancelledEnrollments).toEqual(['seat-1']);
      expect(text()).toContain('Cancelado');
      expect(buttonLabelled(element, 'Cancelar cupo de Ana Torres')).toBeNull();
    });

    it('keeps the seat when the confirmation is dismissed', async () => {
      await render();

      buttonLabelled(element, 'Cancelar cupo de Ana Torres')?.click();
      await settle();
      confirmDialogCancelButton().click();
      await settle();

      expect(classes.cancelledEnrollments).toEqual([]);
    });

    it('explains why a seat could not be cancelled', async () => {
      await render();
      classes.rejection = 'UNKNOWN_CODE';

      buttonLabelled(element, 'Cancelar cupo de Ana Torres')?.click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      expect(alerts()).toContain('No fue posible completar la acción. Intenta de nuevo.');
    });
  });

  describe('cancelling a class', () => {
    it('asks for confirmation and cancels the whole class', async () => {
      await render();

      buttonWithText(element, 'Cancelar clase')?.click();
      await settle();
      expect(document.body.querySelector('.confirm-dialog')?.textContent).toContain(
        '¿Cancelar esta clase?',
      );
      confirmDialogConfirmButton().click();
      await settle();

      expect(classes.cancelledSessions).toEqual(['session-1']);
      expect(text()).toContain('Cancelada');
      expect(buttonWithText(element, 'Cancelar clase')).toBeNull();
    });

    it('keeps the class when the confirmation is dismissed', async () => {
      await render();

      buttonWithText(element, 'Cancelar clase')?.click();
      await settle();
      confirmDialogCancelButton().click();
      await settle();

      expect(classes.cancelledSessions).toEqual([]);
      expect(text()).toContain('Abierta');
    });
  });

  describe('adding a student', () => {
    it('opens the enrollment dialog', async () => {
      await render();

      buttonWithText(element, 'Agregar alumno')?.click();
      await settle();

      expect(document.body.querySelector('.ant-modal-title')?.textContent).toContain(
        'Agregar alumno',
      );
    });

    it('is disabled while there is no active instructor', async () => {
      TestBed.resetTestingModule();
      configure({
        instructors: new FakeInstructorRepository([anIncompleteInstructor()]),
        classes: new FakeClassRepository(),
      });
      await render();

      expect(buttonWithText(element, 'Agregar alumno')?.disabled).toBe(true);
    });
  });
});
