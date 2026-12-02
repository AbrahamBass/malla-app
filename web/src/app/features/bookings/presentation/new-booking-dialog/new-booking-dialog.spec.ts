import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewBookingState } from '../../application/new-booking-state';
import { BookingRepository } from '../../domain/booking-repository';
import { FakeBookingRepository } from '../../testing/fake-booking-repository';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { NewBookingDialog } from './new-booking-dialog';

describe('NewBookingDialog', () => {
  let fixture: ComponentFixture<NewBookingDialog>;
  let repository: FakeBookingRepository;
  let state: NewBookingState;

  const modal = () => document.querySelector<HTMLElement>('.ant-modal');
  const saveButton = () => document.querySelector<HTMLButtonElement>('.ant-modal .ant-btn-primary');
  const text = () => modal()?.textContent ?? '';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function type(id: string, value: string): Promise<void> {
    const input = document.querySelector<HTMLInputElement>(`#${id}`);
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    await settle();
  }

  async function fill(): Promise<void> {
    await type('booking-name', 'Ana');
    await type('booking-phone', '300 123 4567');
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [NewBookingDialog],
      providers: [provideBookingsTesting()],
    });
    repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    state = TestBed.inject(NewBookingState);
    fixture = TestBed.createComponent(NewBookingDialog);
    await settle();
    await state.open({ date: '2026-10-08', hour: 10, courtId: null });
    await settle();
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('quotes the chosen hour', () => {
    expect(text()).toContain('80.000');
  });

  it('starts with the payment pending', () => {
    expect(text()).toContain('Pago pendiente');
  });

  it('waits for the customer before allowing the booking', () => {
    expect(saveButton()?.disabled).toBe(true);
  });

  it('creates the booking and closes', async () => {
    await fill();

    saveButton()?.click();
    await settle();

    expect(repository.created).toEqual([
      expect.objectContaining({ courtId: 'court-1', startHour: 10, endHour: 11, payment: null }),
    ]);
    expect(state.slot()).toBeNull();
  });

  it('stays open and explains a taken hour', async () => {
    repository.rejection = 'TIME_CONFLICT';
    await fill();

    saveButton()?.click();
    await settle();

    expect(text()).toContain('Ese horario ya no está disponible.');
    expect(state.slot()).not.toBeNull();
  });
});
