import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InstructorsState } from '../../application/instructors-state';
import { anAvailability } from '../../testing/builders';
import {
  buttonWithText,
  chooseOption,
  optionLabels,
  overlayText,
  pickDate,
  selectedLabel,
  typeInto,
} from '../../testing/dom-helpers';
import { FakeClassRepository } from '../../testing/fake-class-repository';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { EnrollDialog } from './enroll-dialog';

describe('EnrollDialog', () => {
  let fixture: ComponentFixture<EnrollDialog>;
  let classes: FakeClassRepository;

  const modal = (): HTMLElement | null => document.body.querySelector('.ant-modal');
  const okButton = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary')!;
  const alerts = (): string[] =>
    Array.from(document.body.querySelectorAll('.ant-modal [role="alert"]')).map(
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

  async function open(): Promise<void> {
    fixture.componentRef.setInput('isOpen', true);
    await settle();
  }

  async function fillUntilOffer(): Promise<void> {
    await chooseOption('enroll-instructor', 'Carlos Peña', settle);
    await chooseOption('enroll-hour', '9 AM – 10 AM', settle);
  }

  async function fillContact(): Promise<void> {
    await typeInto('enroll-phone', '300 123 4567', settle);
    await typeInto('enroll-name', 'Ana Torres', settle);
  }

  beforeEach(async () => {
    const fakes = createClassesFakes();
    classes = fakes.classes;
    TestBed.configureTestingModule({
      imports: [EnrollDialog],
      providers: provideClassesTesting(fakes),
    });
    await TestBed.inject(InstructorsState).load();
    fixture = TestBed.createComponent(EnrollDialog);
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('is closed until it is opened', async () => {
    await settle();

    expect(modal()).toBeNull();
  });

  it('asks for the instructor, date, hour, offer, phone and name', async () => {
    await open();

    const labels = Array.from(document.body.querySelectorAll('.ant-modal nz-form-label')).map(
      (label) => label.textContent?.trim(),
    );
    expect(labels).toEqual([
      'Profe',
      'Fecha',
      'Hora',
      'Modalidad',
      'Teléfono del alumno',
      'Nombre del alumno',
    ]);
  });

  it('offers only the active instructors', async () => {
    await open();

    expect(await optionLabels('enroll-instructor', settle)).toEqual(['Carlos Peña']);
  });

  it('starts on the initial date and without availability loaded', async () => {
    await open();

    expect((document.body.querySelector('#enroll-date') as HTMLInputElement | null)?.value).toBe(
      '08/10/2026',
    );
    expect(classes.availabilityRequests).toEqual([]);
    expect(okButton().disabled).toBe(true);
  });

  it('loads the availability of the instructor on that date', async () => {
    await open();

    await chooseOption('enroll-instructor', 'Carlos Peña', settle);

    expect(classes.availabilityRequests).toEqual([
      { instructorId: 'instructor-1', date: '2026-10-08' },
    ]);
    expect(await optionLabels('enroll-hour', settle)).toEqual(['9 AM – 10 AM', '10 AM – 11 AM']);
  });

  it('loads the availability again for the date picked in the calendar', async () => {
    await open();
    await chooseOption('enroll-instructor', 'Carlos Peña', settle);

    await pickDate('enroll-date', '2026-10-09', settle);

    expect(classes.availabilityRequests.at(-1)).toEqual({
      instructorId: 'instructor-1',
      date: '2026-10-09',
    });
  });

  it('preselects the only offer of an hour showing its kind, price and seats', async () => {
    await open();

    await fillUntilOffer();

    expect(selectedLabel('enroll-offer')).toBe('Individual · $ 60.000 · 1 cupo');
  });

  it('lets the user choose among several offers of an hour', async () => {
    await open();
    await chooseOption('enroll-instructor', 'Carlos Peña', settle);

    await chooseOption('enroll-hour', '10 AM – 11 AM', settle);

    expect(selectedLabel('enroll-offer')).toBe('');
    expect(await optionLabels('enroll-offer', settle)).toEqual([
      'Individual · $ 60.000 · 1 cupo',
      'Grupal · $ 30.000 · 3 cupos',
    ]);
  });

  it('says when the instructor has no hours that day', async () => {
    classes.availabilityResult = anAvailability({ slots: [] });
    await open();

    await chooseOption('enroll-instructor', 'Carlos Peña', settle);

    expect(overlayText()).toContain('El profe no tiene horarios disponibles ese día.');
  });

  it('says when the hours could not be loaded', async () => {
    classes.isAvailabilityDown = true;
    await open();

    await chooseOption('enroll-instructor', 'Carlos Peña', settle);

    expect(alerts()).toContain('No fue posible cargar los horarios.');
  });

  it('keeps the button disabled until the phone is valid', async () => {
    await open();
    await fillUntilOffer();

    await typeInto('enroll-phone', '12', settle);

    expect(okButton().disabled).toBe(true);
    expect(alerts()).toContain('Escribe un teléfono válido, por ejemplo 300 123 4567');

    await typeInto('enroll-phone', '3001234567', settle);

    expect(okButton().disabled).toBe(false);
  });

  it('enrolls the student and closes', async () => {
    await open();
    await fillUntilOffer();
    await fillContact();

    okButton().click();
    await settle();

    expect(classes.enrollments).toEqual([
      {
        instructorId: 'instructor-1',
        offerId: 'offer-1',
        date: '2026-10-08',
        startHour: 9,
        customerPhone: '300 123 4567',
        customerName: 'Ana Torres',
      },
    ]);
    expect(modal()).toBeNull();
  });

  it('enrolls a returning student without a name', async () => {
    await open();
    await fillUntilOffer();
    await typeInto('enroll-phone', '3001234567', settle);

    okButton().click();
    await settle();

    expect(classes.enrollments[0].customerName).toBe('');
  });

  it.each([
    ['CUSTOMER_NOT_FOUND', 'Es un alumno nuevo: escribe su nombre para registrarlo.'],
    ['TIME_CONFLICT', 'Ese horario ya no está disponible.'],
    ['CLASS_FULL', 'La clase ya no tiene cupos disponibles.'],
    ['ALREADY_ENROLLED', 'El alumno ya está inscrito en esta clase.'],
    ['INSTRUCTOR_NOT_FOUND', 'El profe no existe o está inactivo.'],
    ['OFFER_NOT_FOUND', 'La modalidad elegida ya no existe.'],
    [
      'CLASS_OFFER_MISMATCH',
      'En ese horario ya hay una clase con otra modalidad. Elige otra opción o cambia el horario.',
    ],
  ])('shows the message of %s and keeps the dialog open', async (code, message) => {
    await open();
    await fillUntilOffer();
    await fillContact();
    classes.rejection = code;

    okButton().click();
    await settle();

    expect(alerts()).toContain(message);
    expect(modal()).not.toBeNull();
  });

  it('loads the availability again when the hour was taken meanwhile', async () => {
    await open();
    await fillUntilOffer();
    await fillContact();
    classes.rejection = 'CLASS_FULL';

    okButton().click();
    await settle();

    expect(classes.availabilityRequests).toHaveLength(2);
    expect(selectedLabel('enroll-hour')).toBe('');
  });

  it('does not reload the availability after a different rejection', async () => {
    await open();
    await fillUntilOffer();
    await fillContact();
    classes.rejection = 'CUSTOMER_NOT_FOUND';

    okButton().click();
    await settle();

    expect(classes.availabilityRequests).toHaveLength(1);
    expect(selectedLabel('enroll-hour')).toBe('9 AM – 10 AM');
  });

  it('forgets the previous values and errors when it is opened again', async () => {
    await open();
    await fillUntilOffer();
    await fillContact();
    classes.rejection = 'CLASS_FULL';
    okButton().click();
    await settle();

    fixture.componentRef.setInput('isOpen', false);
    await settle();
    await open();

    expect(alerts()).toEqual([]);
    expect(selectedLabel('enroll-instructor')).toBe('');
    expect((document.body.querySelector('#enroll-phone') as HTMLInputElement).value).toBe('');
  });

  it('closes with the cancel button without enrolling', async () => {
    await open();

    buttonWithText(document.body, 'Cancelar')?.click();
    await settle();

    expect(modal()).toBeNull();
    expect(classes.enrollments).toEqual([]);
  });
});
