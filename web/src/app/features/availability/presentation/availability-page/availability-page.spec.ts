import { TestBed } from '@angular/core/testing';
import { provideAvailabilityTesting } from '../../testing/provide-availability-testing';
import { AvailabilityPage } from './availability-page';

describe('AvailabilityPage', () => {
  it('renders the weekly schedule and the exceptions cards', async () => {
    await TestBed.configureTestingModule({
      imports: [AvailabilityPage],
      providers: [provideAvailabilityTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(AvailabilityPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const titles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.ant-card-head-title'),
    ).map((title) => title.textContent?.trim());

    expect(titles).toEqual(['Disponibilidad semanal', 'Excepciones horarias']);
  });
});
