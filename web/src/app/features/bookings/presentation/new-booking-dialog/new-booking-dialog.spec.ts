import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SEARCH_DEBOUNCE_MS } from '../../application/customer-search-state';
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
  const text = () => modal()?.textContent?.replace(/\s+/g, ' ') ?? '';
  const buttonWith = (label: string): HTMLButtonElement | null =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('.ant-modal button')).find((button) =>
      button.textContent?.includes(label),
    ) ?? null;
  const methodOption = (label: string): HTMLButtonElement | null =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="radio"]')).find(
      (button) => button.textContent?.trim() === label,
    ) ?? null;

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

  async function search(term: string): Promise<void> {
    await type('customer-search', term);
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    await settle();
  }

  async function chooseCustomer(term = 'laura'): Promise<void> {
    await search(term);
    document.querySelector<HTMLButtonElement>('.result')?.click();
    await settle();
  }

  async function fillNewCustomer(): Promise<void> {
    buttonWith('Crear cliente nuevo')?.click();
    await settle();
    await type('booking-name', 'Ana');
    await type('booking-phone', '300 123 4567');
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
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
    vi.useRealTimers();
  });

  it('quotes the chosen hour as the total', () => {
    expect(document.querySelector('.total__amount')?.textContent?.trim()).toBe('$ 80.000');
  });

  it('shows the date card with the hours of the booking', () => {
    expect(document.querySelector('.card__day')?.textContent?.trim()).toBe('8');
    expect(document.querySelector('.card__times')?.textContent?.trim()).toBe('10:00 AM – 11:00 AM');
  });

  it('shows the selected court with its color', () => {
    expect(text()).toContain('Cancha 1');
    expect(document.querySelector('.ant-select-selection-item .court-dot')).not.toBeNull();
  });

  it('starts with the payment pending', () => {
    expect(methodOption('Pago pendiente')?.getAttribute('aria-checked')).toBe('true');
  });

  it('asks for a customer before allowing the booking', () => {
    expect(saveButton()?.disabled).toBe(true);
    expect(text()).toContain('Escribe al menos 2 caracteres');
  });

  describe('with an existing customer', () => {
    it('lists the matching customers once the user stops typing', async () => {
      await search('torres');

      const names = Array.from(document.querySelectorAll('.result__name')).map((name) =>
        name.textContent?.trim(),
      );
      expect(names).toEqual(['Ana Torres', 'Andrés Torres']);
    });

    it('does not search for each keystroke', async () => {
      await type('customer-search', 'l');
      await type('customer-search', 'la');
      await type('customer-search', 'lau');
      await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
      await settle();

      expect(repository.customerQueries).toHaveLength(1);
    });

    it('shows the selected customer and allows the booking', async () => {
      await chooseCustomer();

      expect(document.querySelector('.customer-card')?.textContent).toContain('Laura Gómez');
      expect(document.querySelector('.customer-card')?.textContent).toContain('3109876543');
      expect(saveButton()?.disabled).toBe(false);
    });

    it('goes back to searching when the customer is changed', async () => {
      await chooseCustomer();

      buttonWith('Cambiar')?.click();
      await settle();

      expect(document.querySelector('.customer-card')).toBeNull();
      expect(document.querySelector('#customer-search')).not.toBeNull();
      expect(saveButton()?.disabled).toBe(true);
    });

    it('creates the booking for the selected customer and closes', async () => {
      await chooseCustomer();

      saveButton()?.click();
      await settle();

      expect(repository.created).toEqual([
        expect.objectContaining({
          courtId: 'court-1',
          startHour: 10,
          endHour: 11,
          customerName: 'Laura Gómez',
          customerPhone: '3109876543',
          payment: null,
        }),
      ]);
      expect(state.slot()).toBeNull();
    });
  });

  describe('with a new customer', () => {
    it('keeps the booking blocked until the name and phone are valid', async () => {
      buttonWith('Crear cliente nuevo')?.click();
      await settle();
      expect(saveButton()?.disabled).toBe(true);

      await type('booking-name', 'Ana');
      await type('booking-phone', '12');

      expect(saveButton()?.disabled).toBe(true);
      expect(text()).toContain('Escribe un teléfono válido');
    });

    it('creates the booking with the typed customer', async () => {
      await fillNewCustomer();

      saveButton()?.click();
      await settle();

      expect(repository.created).toEqual([
        expect.objectContaining({ customerName: 'Ana', customerPhone: '300 123 4567' }),
      ]);
    });

    it('starts with the name that was already typed in the search', async () => {
      await search('Zacarías');

      buttonWith('Crear cliente nuevo')?.click();
      await settle();

      expect(document.querySelector<HTMLInputElement>('#booking-name')?.value).toBe('Zacarías');
      expect(document.querySelector<HTMLInputElement>('#booking-phone')?.value).toBe('');
    });

    it('starts with the phone when digits were typed in the search', async () => {
      await search('3159998877');

      buttonWith('Crear cliente nuevo')?.click();
      await settle();

      expect(document.querySelector<HTMLInputElement>('#booking-name')?.value).toBe('');
      expect(document.querySelector<HTMLInputElement>('#booking-phone')?.value).toBe('3159998877');
    });

    it('can go back to searching for an existing customer', async () => {
      buttonWith('Crear cliente nuevo')?.click();
      await settle();

      buttonWith('Buscar un cliente existente')?.click();
      await settle();

      expect(document.querySelector('#customer-search')).not.toBeNull();
    });
  });

  describe('payment', () => {
    it('registers a payment with the chosen method', async () => {
      await chooseCustomer();

      methodOption('Efectivo')?.click();
      await settle();
      saveButton()?.click();
      await settle();

      expect(repository.created[0].payment).toEqual({ method: 'cash', amount: 80000 });
    });

    it('registers a partial payment', async () => {
      await chooseCustomer();

      methodOption('Datáfono')?.click();
      await settle();
      await type('booking-amount', '30000');
      saveButton()?.click();
      await settle();

      expect(repository.created[0].payment).toEqual({ method: 'card_terminal', amount: 30000 });
    });

    it('never lets the payment go above the total', async () => {
      await chooseCustomer();

      methodOption('Transferencia')?.click();
      await settle();
      await type('booking-amount', '999999');
      saveButton()?.click();
      await settle();

      expect(repository.created[0].payment).toEqual({ method: 'transfer', amount: 80000 });
    });
  });

  it('stays open and explains a taken hour', async () => {
    repository.rejection = 'TIME_CONFLICT';
    await chooseCustomer();

    saveButton()?.click();
    await settle();

    expect(text()).toContain('Ese horario ya no está disponible.');
    expect(state.slot()).not.toBeNull();
  });

  it('says when there are no courts for the hour', async () => {
    repository.courtHours = [];
    await state.open({ date: '2026-10-08', hour: 10, courtId: null });
    await settle();

    expect(text()).toContain('No hay canchas disponibles en este horario.');
  });

  it('closes with the close button', async () => {
    buttonWith('Cerrar')?.click();
    await settle();

    expect(state.slot()).toBeNull();
  });
});
