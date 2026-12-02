import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingCalendarState } from '../../application/booking-calendar-state';
import { aCourt } from '../../testing/builders';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { CourtFilter } from './court-filter';

describe('CourtFilter', () => {
  let fixture: ComponentFixture<CourtFilter>;
  let element: HTMLElement;
  let state: BookingCalendarState;

  const labels = (): HTMLLabelElement[] =>
    Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-checkbox]'));
  const checkbox = (text: string): HTMLInputElement =>
    labels()
      .find((label) => label.textContent?.trim() === text)!
      .querySelector('input')!;
  const onlyButton = (court: string): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>(`button[aria-label="Ver solo ${court}"]`)!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [CourtFilter],
      providers: [
        provideBookingsTesting({
          courts: [
            aCourt(),
            aCourt({ id: 'court-2', name: 'Pádel A', colorIndex: 3 }),
            aCourt({ id: 'court-3', name: 'Tenis 1', colorIndex: 4 }),
          ],
        }),
      ],
    });
    state = TestBed.inject(BookingCalendarState);
    fixture = TestBed.createComponent(CourtFilter);
    element = fixture.nativeElement;
    await settle();
  });

  it('lists every court with its color, all checked', () => {
    const courts = labels().map((label) => label.textContent?.trim());

    expect(courts).toEqual(['Todas las canchas', 'Cancha 1', 'Pádel A', 'Tenis 1']);
    expect(labels().every((label) => label.querySelector('input')?.checked)).toBe(true);
    expect(
      Array.from(element.querySelectorAll<HTMLElement>('.court__color')).map(
        (dot) => dot.style.backgroundColor,
      ),
    ).toEqual(['var(--court-color-1)', 'var(--court-color-3)', 'var(--court-color-4)']);
  });

  it('hides a court when it is unchecked', async () => {
    checkbox('Pádel A').click();
    await settle();

    expect(state.visibleCourtIds()).toEqual(['court-1', 'court-3']);
    expect(checkbox('Pádel A').checked).toBe(false);
  });

  it('shows the all courts option as partial when only some are visible', async () => {
    checkbox('Pádel A').click();
    await settle();

    expect(element.querySelector('.ant-checkbox-indeterminate')).not.toBeNull();
    expect(checkbox('Todas las canchas').checked).toBe(false);
  });

  it('hides every court when all courts is unchecked', async () => {
    checkbox('Todas las canchas').click();
    await settle();

    expect(state.visibleCourtIds()).toEqual([]);
    expect(labels().every((label) => !label.querySelector('input')?.checked)).toBe(true);
  });

  it('shows every court again when all courts is checked', async () => {
    state.hideAllCourts();
    await settle();

    checkbox('Todas las canchas').click();
    await settle();

    expect(state.allCourtsVisible()).toBe(true);
  });

  it('shows only the chosen court with the Solo button', async () => {
    onlyButton('Tenis 1').click();
    await settle();

    expect(state.visibleCourtIds()).toEqual(['court-3']);
    expect(checkbox('Tenis 1').checked).toBe(true);
    expect(checkbox('Cancha 1').checked).toBe(false);
  });
});
