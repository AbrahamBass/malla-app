import { TestBed } from '@angular/core/testing';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { DateCard } from './date-card';

describe('DateCard', () => {
  it('shows the month, day, weekday and hours of the booking', () => {
    TestBed.configureTestingModule({
      imports: [DateCard],
      providers: [provideBookingsTesting()],
    });
    const fixture = TestBed.createComponent(DateCard);
    fixture.componentRef.setInput('date', '2026-10-08');
    fixture.componentRef.setInput('times', '6:00 PM – 7:00 PM');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) => element.querySelector(selector)?.textContent?.trim();

    expect(text('.card__month')).toBe('oct 2026');
    expect(text('.card__day')).toBe('8');
    expect(text('.card__weekday')).toBe('jueves');
    expect(text('.card__times')).toBe('6:00 PM – 7:00 PM');
  });
});
