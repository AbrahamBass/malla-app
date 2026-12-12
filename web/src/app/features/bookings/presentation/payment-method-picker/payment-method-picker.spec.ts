import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { PaymentMethodPicker } from './payment-method-picker';
import { PAYMENT_CHOICE_OPTIONS, PAYMENT_METHOD_OPTIONS, PaymentOption } from './payment-options';

describe('PaymentMethodPicker', () => {
  let fixture: ComponentFixture<PaymentMethodPicker<string>>;

  const buttons = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('button[role="radio"]'));

  function render(options: readonly PaymentOption<string>[]): void {
    TestBed.configureTestingModule({
      imports: [PaymentMethodPicker],
      providers: [provideBookingsTesting()],
    });
    fixture = TestBed.createComponent<PaymentMethodPicker<string>>(PaymentMethodPicker);
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', options[0].value);
    fixture.detectChanges();
  }

  it('offers cash, card terminal and transfer with their icons', () => {
    render(PAYMENT_METHOD_OPTIONS);

    expect(buttons().map((button) => button.textContent?.trim())).toEqual([
      'Efectivo',
      'Datáfono',
      'Transferencia',
    ]);
    expect(buttons().every((button) => button.querySelector('nz-icon svg') !== null)).toBe(true);
  });

  it('also offers paying later when asked to', () => {
    render(PAYMENT_CHOICE_OPTIONS);

    expect(buttons()[0].textContent?.trim()).toBe('Pago pendiente');
    expect(buttons()).toHaveLength(4);
  });

  it('marks the selected option', () => {
    render(PAYMENT_METHOD_OPTIONS);

    expect(buttons().map((button) => button.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
  });

  it('selects the option that is clicked', () => {
    render(PAYMENT_METHOD_OPTIONS);

    buttons()[2].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe('transfer');
    expect(buttons()[2].getAttribute('aria-checked')).toBe('true');
  });
});
