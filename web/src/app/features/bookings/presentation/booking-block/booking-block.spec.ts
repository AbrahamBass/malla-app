import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Booking } from '../../domain/booking';
import { aBooking, aCourt } from '../../testing/builders';
import { BlockLayout, BookingBlock } from './booking-block';

describe('BookingBlock', () => {
  let fixture: ComponentFixture<BookingBlock>;
  let element: HTMLElement;

  const layout: BlockLayout = { topPercent: 25, heightPercent: 10, lane: 1, laneCount: 2 };
  const button = (): HTMLButtonElement => element.querySelector('button')!;

  async function render(
    booking: Booking = aBooking(),
    showCourt = false,
    blockLayout: BlockLayout = layout,
  ): Promise<void> {
    await TestBed.configureTestingModule({ imports: [BookingBlock] }).compileComponents();
    fixture = TestBed.createComponent(BookingBlock);
    fixture.componentRef.setInput('booking', booking);
    fixture.componentRef.setInput('court', aCourt({ name: 'Cancha 1', colorIndex: 2 }));
    fixture.componentRef.setInput('layout', blockLayout);
    fixture.componentRef.setInput('showCourt', showCourt);
    element = fixture.nativeElement;
    fixture.detectChanges();
  }

  it('shows the time range and the customer', async () => {
    await render(aBooking({ from: '18:00', to: '19:30', customerName: 'Ana Torres' }));

    expect(element.querySelector('.block__time')?.textContent).toBe('6:00 PM – 7:30 PM');
    expect(element.querySelector('.block__customer')?.textContent).toBe('Ana Torres');
  });

  it('shows the court name only when requested', async () => {
    await render(aBooking(), false);
    expect(element.querySelector('.block__court')).toBeNull();

    TestBed.resetTestingModule();
    await render(aBooking(), true);
    expect(element.querySelector('.block__court')?.textContent).toBe('Cancha 1');
  });

  it('is positioned from its layout', async () => {
    await render();

    expect(element.style.top).toBe('25%');
    expect(element.style.height).toBe('10%');
    expect(element.style.left).toBe('50%');
    expect(element.style.width).toBe('50%');
  });

  it('uses the full width when it has no neighbours', async () => {
    await render(aBooking(), false, { ...layout, lane: 0, laneCount: 1 });

    expect(element.style.left).toBe('0%');
    expect(element.style.width).toBe('100%');
  });

  it('takes the color of its court', async () => {
    await render();

    expect(button().style.backgroundColor).toBe('var(--court-color-2)');
  });

  it.each(['pending', 'confirmed', 'completed', 'cancelled', 'no_show'] as const)(
    'marks the %s status with its class',
    async (status) => {
      await render(aBooking({ status }));

      expect(button().classList.contains(`block--${status}`)).toBe(true);
    },
  );

  it('shows the class label and its own color for a class hold', async () => {
    await render(aBooking({ isClass: true }));

    expect(element.querySelector('.block__kind')?.textContent).toBe('Clase');
    expect(button().style.backgroundColor).toBe('var(--class-color)');
    expect(button().classList.contains('block--class')).toBe(true);
  });

  it('does not show the class label for a regular booking', async () => {
    await render(aBooking());

    expect(element.querySelector('.block__kind')).toBeNull();
    expect(button().classList.contains('block--class')).toBe(false);
  });

  it('has an accessible description', async () => {
    await render(aBooking({ customerName: 'Ana Torres', status: 'pending' }));

    expect(button().getAttribute('aria-label')).toBe(
      'Ana Torres, Cancha 1, 6:00 PM – 7:00 PM, Pendiente',
    );
  });

  it('emits the booking when clicked', async () => {
    const booking = aBooking();
    await render(booking);
    const opened: Booking[] = [];
    fixture.componentInstance.opened.subscribe((value) => opened.push(value));

    button().click();

    expect(opened).toEqual([booking]);
  });
});
