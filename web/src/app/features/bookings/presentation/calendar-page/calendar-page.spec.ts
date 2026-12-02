import { TestBed } from '@angular/core/testing';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { CalendarPage } from './calendar-page';

describe('CalendarPage', () => {
  it('renders the mini calendar, the court filter, the legend and the big calendar', async () => {
    TestBed.configureTestingModule({
      imports: [CalendarPage],
      providers: [provideBookingsTesting()],
    });
    const fixture = TestBed.createComponent(CalendarPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const titles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.ant-card-head-title'),
    ).map((title) => title.textContent?.trim());

    expect(titles).toEqual(['Calendario', 'Canchas', 'Estados', 'Reservas']);
  });
});
