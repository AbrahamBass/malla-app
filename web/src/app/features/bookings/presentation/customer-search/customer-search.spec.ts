import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SEARCH_DEBOUNCE_MS, SEARCH_PAGE_SIZE } from '../../application/customer-search-state';
import { CustomerSummary } from '../../domain/customer';
import { BookingRepository } from '../../domain/booking-repository';
import { FakeBookingRepository } from '../../testing/fake-booking-repository';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { CustomerSearch } from './customer-search';

describe('CustomerSearch', () => {
  let fixture: ComponentFixture<CustomerSearch>;
  let repository: FakeBookingRepository;
  let selected: CustomerSummary[];
  let newTerms: string[];

  const element = (): HTMLElement => fixture.nativeElement;
  const text = (): string => element().textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const buttonWith = (label: string): HTMLButtonElement | null =>
    Array.from(element().querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    ) ?? null;

  async function type(value: string): Promise<void> {
    const input = element().querySelector<HTMLInputElement>('#customer-search');
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
  }

  async function waitForDebounce(): Promise<void> {
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    TestBed.configureTestingModule({
      imports: [CustomerSearch],
      providers: [provideBookingsTesting()],
    });
    repository = TestBed.inject(BookingRepository) as FakeBookingRepository;
    fixture = TestBed.createComponent(CustomerSearch);
    selected = [];
    newTerms = [];
    fixture.componentInstance.selected.subscribe((customer) => selected.push(customer));
    fixture.componentInstance.newRequested.subscribe((term) => newTerms.push(term));
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('explains how to search before anything is typed', () => {
    expect(text()).toContain('Escribe al menos 2 caracteres');
  });

  it('puts a search icon in front of the input', () => {
    expect(element().querySelector('.ant-input-prefix nz-icon svg')).not.toBeNull();
  });

  it('always offers creating a new customer', () => {
    expect(buttonWith('Crear cliente nuevo')).not.toBeNull();
  });

  it('does not search for each keystroke', async () => {
    await type('a');
    await type('an');
    await type('ana');
    await waitForDebounce();

    expect(repository.customerQueries).toHaveLength(1);
  });

  it('shows a spinner while it searches', async () => {
    await type('ana');

    expect(element().querySelector('nz-spin')).not.toBeNull();
    expect(text()).toContain('Buscando clientes');
  });

  it('lists the customers found with their phone', async () => {
    await type('torres');
    await waitForDebounce();

    const names = Array.from(element().querySelectorAll('.result__name')).map((name) =>
      name.textContent?.trim(),
    );
    const phones = Array.from(element().querySelectorAll('.result__phone')).map((phone) =>
      phone.textContent?.trim(),
    );

    expect(names).toEqual(['Ana Torres', 'Andrés Torres']);
    expect(phones).toEqual(['3001234567', '3112223344']);
  });

  it('highlights the part that matches', async () => {
    await type('tor');
    await waitForDebounce();

    const marks = Array.from(element().querySelectorAll('mark')).map((mark) => mark.textContent);

    expect(marks).toEqual(['Tor', 'Tor']);
  });

  it('announces the selected customer', async () => {
    await type('laura');
    await waitForDebounce();

    element().querySelector<HTMLButtonElement>('.result')?.click();

    expect(selected).toEqual([expect.objectContaining({ fullName: 'Laura Gómez' })]);
  });

  it('says when nothing matches and offers to create the customer with what was typed', async () => {
    await type('Zacarías');
    await waitForDebounce();

    expect(text()).toContain('No encontramos clientes con «Zacarías»');

    buttonWith('Crear cliente nuevo')?.click();

    expect(newTerms).toEqual(['Zacarías']);
  });

  it('tells how many customers are shown when there are more', async () => {
    repository.customers = Array.from({ length: 12 }, (_, index) => ({
      id: `c-${index}`,
      fullName: `Cliente ${index}`,
      phone: '3000000000',
    }));

    await type('cliente');
    await waitForDebounce();

    expect(text()).toContain(`Mostrando ${SEARCH_PAGE_SIZE} de 12`);
  });

  it('does not show the counter when everything fits', async () => {
    await type('torres');
    await waitForDebounce();

    expect(text()).not.toContain('Mostrando');
  });

  it('reports a failed search and lets the user try again', async () => {
    repository.searchRejection = 'UNKNOWN';
    await type('ana');
    await waitForDebounce();
    expect(text()).toContain('No fue posible buscar clientes');

    repository.searchRejection = null;
    buttonWith('Reintentar')?.click();
    await waitForDebounce();

    expect(element().querySelectorAll('.result').length).toBeGreaterThan(0);
  });
});
