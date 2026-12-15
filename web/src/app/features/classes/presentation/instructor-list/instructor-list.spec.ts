import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { buttonLabelled, buttonWithText, overlayText, typeInto } from '../../testing/dom-helpers';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorList } from './instructor-list';

describe('InstructorList', () => {
  let fixture: ComponentFixture<InstructorList>;
  let element: HTMLElement;
  let instructors: FakeInstructorRepository;

  const text = (): string => element.textContent?.replace(/\s+/g, ' ') ?? '';
  const cardNames = (): string[] =>
    Array.from(element.querySelectorAll('.card__name')).map((name) => name.textContent!.trim());
  const modalOk = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary')!;
  const modalTitle = (): string =>
    document.body.querySelector('.ant-modal-title')?.textContent?.trim() ?? '';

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
    fixture = TestBed.createComponent(InstructorList);
    element = fixture.nativeElement;
    await settle();
  }

  function configure(repository: FakeInstructorRepository): void {
    instructors = repository;
    TestBed.configureTestingModule({
      imports: [InstructorList],
      providers: provideClassesTesting({ ...createClassesFakes(), instructors }),
    });
  }

  beforeEach(() => configure(new FakeInstructorRepository()));

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  describe('listing', () => {
    it('shows a skeleton while the instructors load', async () => {
      fixture = TestBed.createComponent(InstructorList);
      element = fixture.nativeElement;
      const loading = TestBed.inject(InstructorsState).load();
      fixture.detectChanges();

      expect(element.querySelector('nz-skeleton')).not.toBeNull();
      await loading;
      await settle();
      expect(element.querySelector('nz-skeleton')).toBeNull();
    });

    it('shows one card per instructor', async () => {
      await render();

      expect(cardNames()).toEqual(['Carlos Peña', 'Lucía Ramos']);
    });

    it('says there are no instructors yet', async () => {
      TestBed.resetTestingModule();
      configure(new FakeInstructorRepository([]));
      await render();

      expect(text()).toContain('Todavía no hay profes');
    });

    it('shows an error with a retry button', async () => {
      instructors.isDown = true;
      await render();

      expect(text()).toContain('No fue posible cargar los profes.');

      instructors.isDown = false;
      buttonWithText(element, 'Reintentar')?.click();
      await settle();

      expect(cardNames()).toHaveLength(2);
    });
  });

  describe('creating an instructor', () => {
    async function openDialog(): Promise<void> {
      buttonWithText(element, 'Nuevo profe')?.click();
      await settle();
    }

    it('opens a dialog asking for name, category and a short bio with a counter', async () => {
      await render();

      await openDialog();

      expect(modalTitle()).toBe('Nuevo profe');
      expect(overlayText()).toContain('Nombre');
      expect(overlayText()).toContain('Categoría deportiva');
      expect(overlayText()).toContain('Descripción corta');
      expect(overlayText()).toContain('0/240');
    });

    it('counts the characters of the bio', async () => {
      await render();
      await openDialog();

      await typeInto('new-instructor-bio', 'Entrenador', settle);

      expect(overlayText()).toContain('10/240');
    });

    it('limits the bio to 240 characters in the field', async () => {
      await render();
      await openDialog();

      expect(document.body.querySelector('#new-instructor-bio')?.getAttribute('maxlength')).toBe(
        '240',
      );
    });

    it('does not allow creating until name and category are filled', async () => {
      await render();
      await openDialog();
      expect(modalOk().disabled).toBe(true);

      await typeInto('new-instructor-name', 'Marta Díaz', settle);
      expect(modalOk().disabled).toBe(true);

      await typeInto('new-instructor-category', 'Tenis', settle);
      expect(modalOk().disabled).toBe(false);
    });

    it('creates the instructor inactive and adds its card', async () => {
      await render();
      await openDialog();
      await typeInto('new-instructor-name', ' Marta Díaz ', settle);
      await typeInto('new-instructor-category', 'Tenis', settle);
      await typeInto('new-instructor-bio', 'Campeona regional', settle);

      modalOk().click();
      await settle();

      expect(instructors.created).toEqual([
        { name: 'Marta Díaz', bio: 'Campeona regional', category: 'Tenis', isActive: false },
      ]);
      expect(cardNames()).toEqual(['Carlos Peña', 'Lucía Ramos', 'Marta Díaz']);
      expect(document.body.querySelector('.ant-modal')).toBeNull();
      expect(text()).toContain('Inactivo');
    });

    it('keeps the dialog open and explains a rejected creation', async () => {
      await render();
      await openDialog();
      await typeInto('new-instructor-name', 'Marta Díaz', settle);
      await typeInto('new-instructor-category', 'Tenis', settle);
      instructors.rejection = 'UNKNOWN_CODE';

      modalOk().click();
      await settle();

      expect(overlayText()).toContain('No fue posible completar la acción. Intenta de nuevo.');
      expect(cardNames()).toHaveLength(2);
    });

    it('starts empty every time it is opened', async () => {
      await render();
      await openDialog();
      await typeInto('new-instructor-name', 'Marta', settle);
      buttonWithText(document.body, 'Cancelar')?.click();
      await settle();

      await openDialog();

      expect((document.body.querySelector('#new-instructor-name') as HTMLInputElement).value).toBe(
        '',
      );
    });
  });

  describe('editing', () => {
    it('opens the editor with data, photo, schedule and offers', async () => {
      await render();

      buttonLabelled(element, 'Editar Carlos Peña')?.click();
      await settle();

      expect(modalTitle()).toBe('Editar profe');
      const titles = Array.from(document.body.querySelectorAll('.ant-modal h3')).map((title) =>
        title.textContent?.trim(),
      );
      expect(titles).toEqual(['Datos', 'Foto', 'Horario semanal', 'Modalidades y precios']);
    });

    it('closes the editor with the close button', async () => {
      await render();
      buttonLabelled(element, 'Editar Carlos Peña')?.click();
      await settle();

      buttonWithText(document.body, 'Cerrar')?.click();
      await settle();

      expect(document.body.querySelector('.ant-modal')).toBeNull();
    });

    it('shows the checklist of an inactive instructor in the card after a refused activation', async () => {
      await render();
      buttonLabelled(element, 'Editar Lucía Ramos')?.click();
      await settle();

      document.body.querySelector<HTMLElement>('nz-switch')?.click();
      await settle();

      expect(instructors.updates).toHaveLength(1);
      expect(text()).toContain('Para activarlo falta');
    });
  });
});
