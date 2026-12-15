import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Instructor } from '../../domain/instructor';
import { aPhoto, anIncompleteInstructor, anInstructor } from '../../testing/builders';
import { buttonLabelled } from '../../testing/dom-helpers';
import { provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorCard } from './instructor-card';

describe('InstructorCard', () => {
  let fixture: ComponentFixture<InstructorCard>;
  let element: HTMLElement;

  const text = (): string => element.textContent?.replace(/\s+/g, ' ') ?? '';

  function render(instructor: Instructor): void {
    TestBed.configureTestingModule({
      imports: [InstructorCard],
      providers: provideClassesTesting(),
    });
    fixture = TestBed.createComponent(InstructorCard);
    fixture.componentRef.setInput('instructor', instructor);
    element = fixture.nativeElement;
    fixture.detectChanges();
  }

  it('shows the photo at 400 px with the name, category and offers', () => {
    render(anInstructor({ photo: aPhoto({ url400: 'https://cdn.test/a-400.jpg' }) }));

    expect(element.querySelector('img')?.getAttribute('src')).toBe('https://cdn.test/a-400.jpg');
    expect(text()).toContain('Carlos Peña');
    expect(text()).toContain('Pádel');
    expect(text()).toContain('Individual $ 60.000 · Grupal $ 30.000 (hasta 4 alumnos)');
  });

  it('shows a placeholder when there is no photo', () => {
    render(anInstructor({ photo: null }));

    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('[aria-label="Sin foto"]')).not.toBeNull();
  });

  it('tags an active instructor as Activo without a checklist', () => {
    render(anInstructor());

    expect(element.querySelector('nz-tag')?.textContent?.trim()).toBe('Activo');
    expect(text()).not.toContain('Para activarlo falta');
  });

  it('tags an inactive instructor as Inactivo with what is missing', () => {
    render(anIncompleteInstructor());

    expect(element.querySelector('nz-tag')?.textContent?.trim()).toBe('Inactivo');
    expect(text()).toContain('Para activarlo falta');
    const items = Array.from(element.querySelectorAll('.card__pending-list li')).map((item) =>
      item.textContent?.trim(),
    );
    expect(items).toEqual(['Agrega la foto del profe.', 'Define al menos una franja semanal.']);
  });

  it('says there are no active offers', () => {
    render(anIncompleteInstructor());

    expect(text()).toContain('Sin modalidades activas');
  });

  it('emits the instructor to edit', () => {
    const instructor = anInstructor();
    render(instructor);
    const edited: Instructor[] = [];
    fixture.componentInstance.edited.subscribe((value) => edited.push(value));

    buttonLabelled(element, 'Editar Carlos Peña')?.click();

    expect(edited).toEqual([instructor]);
  });
});
