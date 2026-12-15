import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClassSession } from '../../domain/class-session';
import { aSeat, aSession } from '../../testing/builders';
import { buttonLabelled, buttonWithText } from '../../testing/dom-helpers';
import { provideClassesTesting } from '../../testing/provide-classes-testing';
import { ClassSessionCard, SeatCancellation } from './class-session-card';

describe('ClassSessionCard', () => {
  let fixture: ComponentFixture<ClassSessionCard>;
  let element: HTMLElement;

  const text = (): string => element.textContent?.replace(/\s+/g, ' ') ?? '';
  const tags = (): string[] =>
    Array.from(element.querySelectorAll('nz-tag')).map((tag) => tag.textContent?.trim() ?? '');

  function render(session: ClassSession = aSession(), isBusy = false): void {
    TestBed.configureTestingModule({
      imports: [ClassSessionCard],
      providers: provideClassesTesting(),
    });
    fixture = TestBed.createComponent(ClassSessionCard);
    fixture.componentRef.setInput('session', session);
    fixture.componentRef.setInput('isBusy', isBusy);
    element = fixture.nativeElement;
    fixture.detectChanges();
  }

  it('shows the hours, kind and status tags and the seats taken', () => {
    render(aSession({ kind: 'group', capacity: 4, seats: [aSeat(), aSeat({ id: 'seat-2' })] }));

    expect(text()).toContain('6 PM – 7 PM');
    expect(text()).toContain('Cupos 2/4');
    expect(tags().slice(0, 2)).toEqual(['Grupal', 'Abierta']);
  });

  it('does not count cancelled seats as taken', () => {
    render(
      aSession({
        kind: 'group',
        capacity: 4,
        seats: [aSeat(), aSeat({ id: 'seat-2', status: 'cancelled' })],
      }),
    );

    expect(text()).toContain('Cupos 1/4');
  });

  it.each([
    ['held', 'Reservado'],
    ['confirmed', 'Confirmado'],
    ['cancelled', 'Cancelado'],
  ] as const)('tags a %s seat as %s', (status, label) => {
    render(aSession({ seats: [aSeat({ status })] }));

    expect(tags()).toContain(label);
  });

  it('says when nobody is enrolled', () => {
    render(aSession({ seats: [] }));

    expect(text()).toContain('Todavía no hay alumnos inscritos.');
  });

  it('emits the seat to cancel', () => {
    const session = aSession();
    render(session);
    const cancellations: SeatCancellation[] = [];
    fixture.componentInstance.seatCancelled.subscribe((value) => cancellations.push(value));

    buttonLabelled(element, 'Cancelar cupo de Ana Torres')?.click();

    expect(cancellations).toEqual([{ session, seat: session.seats[0] }]);
  });

  it('emits the class to cancel', () => {
    const session = aSession();
    render(session);
    const cancelled: ClassSession[] = [];
    fixture.componentInstance.sessionCancelled.subscribe((value) => cancelled.push(value));

    buttonWithText(element, 'Cancelar clase')?.click();

    expect(cancelled).toEqual([session]);
  });

  it('offers no cancellation for a cancelled class or a cancelled seat', () => {
    render(aSession({ status: 'cancelled', seats: [aSeat({ status: 'cancelled' })] }));

    expect(buttonWithText(element, 'Cancelar clase')).toBeNull();
    expect(buttonLabelled(element, 'Cancelar cupo de Ana Torres')).toBeNull();
    expect(tags()).toContain('Cancelada');
  });

  it('disables the actions while another change is running', () => {
    render(aSession(), true);

    expect(buttonWithText(element, 'Cancelar clase')?.disabled).toBe(true);
    expect(buttonLabelled(element, 'Cancelar cupo de Ana Torres')?.disabled).toBe(true);
  });
});
