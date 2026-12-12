import { TestBed } from '@angular/core/testing';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { StatusLegend } from './status-legend';

describe('StatusLegend', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusLegend],
      providers: [provideBookingsTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(StatusLegend);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('explains every booking status in order', () => {
    const items = Array.from(element.querySelectorAll('.legend__item'));

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Pendiente',
      'Confirmada',
      'Completada',
      'Cancelada',
      'No asistió',
    ]);
  });

  it('shows each status with its own colored tag and icon', () => {
    const tags = Array.from(element.querySelectorAll('.legend__item nz-tag'));

    expect(tags.map((tag) => tag.className.match(/ant-tag-(\w+)/)?.[1])).toEqual([
      'warning',
      'blue',
      'success',
      'error',
      'purple',
    ]);
    expect(tags.every((tag) => tag.querySelector('nz-icon svg') !== null)).toBe(true);
  });
});
