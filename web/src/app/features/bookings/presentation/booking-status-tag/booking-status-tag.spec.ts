import { TestBed } from '@angular/core/testing';
import { BookingStatus } from '../../domain/booking';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { BookingStatusTag } from './booking-status-tag';

describe('BookingStatusTag', () => {
  function render(status: BookingStatus): HTMLElement {
    TestBed.configureTestingModule({
      imports: [BookingStatusTag],
      providers: [provideBookingsTesting()],
    });
    const fixture = TestBed.createComponent(BookingStatusTag);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it.each([
    ['pending', 'Pendiente', 'warning'],
    ['confirmed', 'Confirmada', 'blue'],
    ['completed', 'Completada', 'success'],
    ['cancelled', 'Cancelada', 'error'],
    ['no_show', 'No asistió', 'purple'],
  ] as const)('shows %s as a %s tag in its own color', (status, label, color) => {
    const element = render(status);

    expect(element.textContent?.trim()).toBe(label);
    expect(element.querySelector('nz-tag')?.classList.contains(`ant-tag-${color}`)).toBe(true);
  });

  it.each(['pending', 'confirmed', 'completed', 'cancelled', 'no_show'] as const)(
    'draws an icon for %s',
    (status) => {
      expect(render(status).querySelector('nz-icon svg')).not.toBeNull();
    },
  );
});
