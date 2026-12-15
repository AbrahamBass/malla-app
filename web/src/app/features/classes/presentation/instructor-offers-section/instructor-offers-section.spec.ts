import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { anIncompleteInstructor, anInstructor } from '../../testing/builders';
import {
  buttonLabelled,
  buttonWithText,
  chooseOptionOf,
  selectedLabelOf,
  selectLabelled,
  stubScrolling,
} from '../../testing/dom-helpers';
import { FakeInstructorRepository } from '../../testing/fake-instructor-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { InstructorEditor } from '../instructor-editor/instructor-editor';

describe('InstructorOffersSection', () => {
  let fixture: ComponentFixture<InstructorEditor>;
  let instructors: FakeInstructorRepository;

  const section = (): HTMLElement => document.body.querySelector('app-instructor-offers-section')!;
  const text = (): string => section().textContent?.replace(/\s+/g, ' ') ?? '';
  const saveButton = (): HTMLButtonElement => buttonWithText(section(), 'Guardar modalidades')!;
  const rows = (): HTMLElement[] => Array.from(section().querySelectorAll('.offer'));
  const issues = (): string[] =>
    Array.from(section().querySelectorAll('.offer__issue')).map(
      (issue) => issue.textContent?.trim() ?? '',
    );
  const priceInput = (position: number): HTMLInputElement =>
    section().querySelector<HTMLInputElement>(
      `nz-input-number[aria-label="Precio de la modalidad ${position}"] input`,
    )!;
  const capacityInput = (position: number): HTMLInputElement | null =>
    section().querySelector<HTMLInputElement>(
      `nz-input-number[aria-label="Cupos de la modalidad ${position}"] input`,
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

  async function typePrice(position: number, value: string): Promise<void> {
    const input = priceInput(position);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  async function addOffer(): Promise<void> {
    buttonWithText(section(), 'Agregar modalidad')?.click();
    await settle();
  }

  beforeEach(() => stubScrolling());

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('lists the offers with their kind, price and seats', async () => {
    await open();

    expect(rows()).toHaveLength(2);
    expect(selectedLabelOf(selectLabelled('Tipo de la modalidad 1'))).toBe('Individual');
    expect(selectedLabelOf(selectLabelled('Tipo de la modalidad 2'))).toBe('Grupal');
    expect(priceInput(1).value).toContain('60');
    expect(capacityInput(1)).toBeNull();
    expect(text()).toContain('1 cupo');
    expect(capacityInput(2)?.value).toBe('4');
  });

  it('invites to add an offer when there are none', async () => {
    await open(anIncompleteInstructor());

    expect(text()).toContain('Todavía no hay modalidades');
    expect(rows()).toHaveLength(0);
  });

  it('adds an active individual offer that needs a price before saving', async () => {
    await open(anIncompleteInstructor());

    await addOffer();

    expect(rows()).toHaveLength(1);
    expect(issues()).toEqual(['El precio debe estar entre $ 1 y $ 100.000.000.']);
    expect(saveButton().disabled).toBe(true);
  });

  it('accepts the price once it is typed', async () => {
    await open(anIncompleteInstructor());
    await addOffer();

    await typePrice(1, '45000');

    expect(issues()).toEqual([]);
    expect(saveButton().disabled).toBe(false);
  });

  it('asks for the seats of a group offer, from 2 to 12', async () => {
    await open(anIncompleteInstructor());
    await addOffer();

    await chooseOptionOf(selectLabelled('Tipo de la modalidad 1'), 'Grupal', settle);

    expect(capacityInput(1)).not.toBeNull();
    expect(capacityInput(1)?.value).toBe('2');
  });

  it('goes back to one seat when a group offer becomes individual', async () => {
    await open();

    await chooseOptionOf(selectLabelled('Tipo de la modalidad 2'), 'Individual', settle);

    expect(capacityInput(2)).toBeNull();
  });

  it('removes an offer', async () => {
    await open();

    buttonLabelled(section(), 'Quitar la modalidad 1')?.click();
    await settle();

    expect(rows()).toHaveLength(1);
  });

  it('turns an offer on and off', async () => {
    await open();

    section()
      .querySelector<HTMLElement>('nz-switch[aria-label="Modalidad 1 activa"] button')
      ?.click();
    await settle();
    saveButton().click();
    await settle();

    expect(instructors.offerSaves[0].offers[0].isActive).toBe(false);
  });

  it('saves keeping the ids of the existing rows and sending null for the new ones', async () => {
    await open();
    await addOffer();
    await typePrice(3, '25000');

    saveButton().click();
    await settle();

    expect(instructors.offerSaves).toHaveLength(1);
    expect(instructors.offerSaves[0].offers.map((offer) => offer.id)).toEqual([
      'offer-1',
      'offer-2',
      null,
    ]);
    expect(instructors.offerSaves[0].offers[2]).toMatchObject({
      kind: 'individual',
      price: 25000,
      capacity: 1,
      isActive: true,
    });
    expect(rows()).toHaveLength(3);
  });

  it('explains a refusal of the API', async () => {
    await open();
    instructors.rejection = 'INVALID_CAPACITY';

    saveButton().click();
    await settle();

    expect(text()).toContain('Las clases grupales admiten de 2 a 12 cupos y las individuales 1.');
  });
});
