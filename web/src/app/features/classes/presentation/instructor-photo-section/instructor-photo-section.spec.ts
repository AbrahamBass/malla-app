import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { anIncompleteInstructor, anInstructor } from '../../testing/builders';
import { chooseFile } from '../../testing/dom-helpers';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorEditor } from '../instructor-editor/instructor-editor';

describe('InstructorPhotoSection', () => {
  let fixture: ComponentFixture<InstructorEditor>;
  let instructors: FakeInstructorRepository;

  const section = (): HTMLElement => document.body.querySelector('app-instructor-photo-section')!;
  const text = (): string => section().textContent?.replace(/\s+/g, ' ') ?? '';
  const alertText = (): string =>
    section().querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  const aPng = (size = 1000) =>
    new File([new Uint8Array(size)], 'profe.png', { type: 'image/png' });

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

  it('says the photo is mandatory because it builds trust', async () => {
    await open([anIncompleteInstructor()], 'instructor-2');

    expect(text()).toContain('La foto es obligatoria: da confianza a los jugadores');
  });

  it('shows a placeholder and an upload button when there is no photo', async () => {
    await open([anIncompleteInstructor()], 'instructor-2');

    expect(section().querySelector('img')).toBeNull();
    expect(section().querySelector('[aria-label="Sin foto"]')).not.toBeNull();
    expect(text()).toContain('Subir foto');
  });

  it('shows the current photo and offers to replace it', async () => {
    await open([anInstructor()], 'instructor-1');

    expect(section().querySelector('img')?.getAttribute('src')).toBe(
      'https://cdn.test/photo-400.jpg',
    );
    expect(text()).toContain('Reemplazar foto');
  });

  it('accepts only JPG, PNG and WebP files', async () => {
    await open([anInstructor()], 'instructor-1');

    expect(section().querySelector('input[type="file"]')?.getAttribute('accept')).toBe(
      'image/jpeg,image/png,image/webp',
    );
    expect(text()).toContain('JPG, PNG o WebP, máximo 5 MB');
  });

  it('uploads the chosen file for the instructor and shows the photo', async () => {
    await open([anIncompleteInstructor()], 'instructor-2');
    const file = aPng();

    await chooseFile(file, settle);

    expect(instructors.uploads).toEqual([{ id: 'instructor-2', file }]);
    expect(section().querySelector('img')).not.toBeNull();
    expect(text()).toContain('Reemplazar foto');
  });

  it('replaces the previous photo when another file is uploaded', async () => {
    await open([anInstructor()], 'instructor-1');
    const first = aPng();
    const second = aPng(2000);

    await chooseFile(first, settle);
    await chooseFile(second, settle);

    expect(instructors.uploads.map((upload) => upload.file)).toEqual([first, second]);
    expect(section().querySelectorAll('img')).toHaveLength(1);
  });

  it('refuses a file that is not a supported image without calling the API', async () => {
    await open([anInstructor()], 'instructor-1');

    await chooseFile(new File(['x'], 'profe.gif', { type: 'image/gif' }), settle);

    expect(alertText()).toBe('La imagen no es válida. Usa una foto JPG, PNG o WebP.');
    expect(instructors.uploads).toEqual([]);
  });

  it('refuses a file above 5 MB without calling the API', async () => {
    await open([anInstructor()], 'instructor-1');

    await chooseFile(aPng(5 * 1024 * 1024 + 1), settle);

    expect(alertText()).toBe('Cada foto debe pesar máximo 5 MB.');
    expect(instructors.uploads).toEqual([]);
  });

  it.each([
    ['IMAGE_INVALID', 'La imagen no es válida. Usa una foto JPG, PNG o WebP.'],
    ['IMAGE_TOO_LARGE', 'Cada foto debe pesar máximo 5 MB.'],
    [
      'IMAGE_STORE_UNAVAILABLE',
      'No fue posible guardar la foto en este momento. Intenta de nuevo en unos minutos.',
    ],
    [
      'PHOTO_REQUIRED',
      'La foto es obligatoria mientras el profe esté activo. Reemplázala en lugar de quitarla.',
    ],
  ])('shows the message of %s returned by the API', async (code, message) => {
    await open([anInstructor()], 'instructor-1');
    instructors.rejection = code;

    await chooseFile(aPng(), settle);

    expect(alertText()).toBe(message);
  });

  it('clears the error after a successful upload', async () => {
    await open([anInstructor()], 'instructor-1');
    await chooseFile(new File(['x'], 'a.gif', { type: 'image/gif' }), settle);

    await chooseFile(aPng(), settle);

    expect(alertText()).toBe('');
  });
});
