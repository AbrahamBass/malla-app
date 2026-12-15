import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { anIncompleteInstructor, anInstructor } from '../../testing/builders';
import { buttonWithText, typeInto } from '../../testing/dom-helpers';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorEditor } from '../instructor-editor/instructor-editor';

describe('InstructorDataSection', () => {
  let fixture: ComponentFixture<InstructorEditor>;
  let instructors: FakeInstructorRepository;

  const section = (): HTMLElement => document.body.querySelector('app-instructor-data-section')!;
  const text = (): string => section().textContent?.replace(/\s+/g, ' ') ?? '';
  const field = (id: string): HTMLInputElement => document.body.querySelector(`#${id}`)!;
  const saveButton = (): HTMLButtonElement => buttonWithText(section(), 'Guardar datos')!;
  const activationSwitch = (): HTMLElement => section().querySelector('nz-switch')!;
  const alertItems = (): string[] =>
    Array.from(section().querySelectorAll('[role="alert"] li')).map(
      (item) => item.textContent?.trim() ?? '',
    );

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  async function open(initial: readonly Instructor[], id: string): Promise<void> {
    instructors = new FakeInstructorRepository(initial);
    TestBed.configureTestingModule({
      imports: [InstructorEditor],
      providers: provideClassesTesting({ ...createClassesFakes(), instructors }),
    });
    await TestBed.inject(InstructorsState).load();
    fixture = TestBed.createComponent(InstructorEditor);
    fixture.componentRef.setInput('instructorId', id);
    await settle();
  }

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('shows the saved name, category and bio', async () => {
    await open([anInstructor()], 'instructor-1');

    expect(field('instructor-name').value).toBe('Carlos Peña');
    expect(field('instructor-category').value).toBe('Pádel');
    expect(field('instructor-bio').value).toBe('Entrenador con diez años de experiencia.');
  });

  it('counts the characters of the bio and limits it to 240', async () => {
    await open([anInstructor({ bio: 'Hola' })], 'instructor-1');

    expect(text()).toContain('4/240');
    expect(field('instructor-bio').getAttribute('maxlength')).toBe('240');
  });

  it('does not allow saving while the name or the category is empty', async () => {
    await open([anInstructor()], 'instructor-1');

    await typeInto('instructor-name', '  ', settle);
    expect(saveButton().disabled).toBe(true);

    await typeInto('instructor-name', 'Carlos', settle);
    await typeInto('instructor-category', '', settle);
    expect(saveButton().disabled).toBe(true);
  });

  it('saves the data keeping the activation state', async () => {
    await open([anInstructor()], 'instructor-1');
    await typeInto('instructor-name', ' Carlos P. ', settle);
    await typeInto('instructor-bio', 'Nueva descripción', settle);

    saveButton().click();
    await settle();

    expect(instructors.updates).toEqual([
      {
        id: 'instructor-1',
        draft: {
          name: 'Carlos P.',
          bio: 'Nueva descripción',
          category: 'Pádel',
          isActive: true,
        },
      },
    ]);
    expect(field('instructor-name').value).toBe('Carlos P.');
  });

  it('explains a rejected save', async () => {
    await open([anInstructor()], 'instructor-1');
    instructors.rejection = 'UNKNOWN_CODE';
    await typeInto('instructor-name', 'Otro', settle);

    saveButton().click();
    await settle();

    expect(text()).toContain('No fue posible completar la acción. Intenta de nuevo.');
  });

  it('keeps the unsaved edits while another section is saved', async () => {
    await open([anInstructor()], 'instructor-1');
    await typeInto('instructor-name', 'Nombre sin guardar', settle);

    buttonWithText(document.body, 'Guardar horario')?.click();
    await settle();

    expect(instructors.schedules).toHaveLength(1);
    expect(field('instructor-name').value).toBe('Nombre sin guardar');
  });

  describe('activation switch', () => {
    it('shows an inactive instructor as Inactivo', async () => {
      await open([anIncompleteInstructor()], 'instructor-2');

      expect(text()).toContain('Inactivo');
    });

    it('activates an instructor that is complete', async () => {
      await open([anInstructor({ isActive: false })], 'instructor-1');

      activationSwitch().click();
      await settle();

      expect(instructors.updates[0].draft.isActive).toBe(true);
      expect(text()).toContain('Activo: aparece para dar clases');
    });

    it('lists what is missing when the API refuses the activation', async () => {
      await open([anIncompleteInstructor()], 'instructor-2');

      activationSwitch().click();
      await settle();

      expect(text()).toContain('Al profe aún le faltan datos para activarse. Revisa la lista.');
      expect(alertItems()).toEqual([
        'Agrega la foto del profe.',
        'Define al menos una franja semanal.',
        'Crea al menos una modalidad activa.',
      ]);
      expect(text()).toContain('Inactivo');
    });

    it('deactivates an active instructor with isActive false', async () => {
      await open([anInstructor()], 'instructor-1');

      activationSwitch().click();
      await settle();

      expect(instructors.updates[0].draft.isActive).toBe(false);
      expect(text()).toContain('Inactivo');
    });

    it('does not show the missing list of another section', async () => {
      await open([anIncompleteInstructor()], 'instructor-2');
      instructors.rejection = 'UNKNOWN_CODE';

      activationSwitch().click();
      await settle();

      expect(alertItems()).toEqual([]);
    });
  });
});
