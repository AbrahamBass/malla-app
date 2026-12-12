import { ComponentFixture, TestBed } from '@angular/core/testing';
import { aPayment } from '../../testing/builders';
import { provideBookingsTesting } from '../../testing/provide-bookings-testing';
import { PaymentQr, QrSize } from './payment-qr';

describe('PaymentQr', () => {
  let fixture: ComponentFixture<PaymentQr>;
  let writeText: ReturnType<typeof vi.fn>;

  const element = (): HTMLElement => fixture.nativeElement;
  const buttonWith = (text: string): HTMLButtonElement | null =>
    Array.from(element().querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    ) ?? null;

  function render(size: QrSize = 'compact'): void {
    TestBed.configureTestingModule({
      imports: [PaymentQr],
      providers: [provideBookingsTesting()],
    });
    fixture = TestBed.createComponent(PaymentQr);
    fixture.componentRef.setInput(
      'payment',
      aPayment({
        method: 'transfer',
        status: 'pending',
        amount: 40000,
        qr: 'data:image/png;base64,AAAA',
        brebKey: '@llave123',
      }),
    );
    fixture.componentRef.setInput('size', size);
    fixture.detectChanges();
  }

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('shows the QR image, the amount and the instructions', () => {
    render();

    expect(element().querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
    expect(element().textContent).toContain('$ 40.000');
    expect(element().textContent).toContain('El cliente escanea el QR para pagar');
  });

  it('shows the Bre-B key', () => {
    render();

    expect(element().querySelector('code')?.textContent).toBe('@llave123');
  });

  it('copies the Bre-B key and confirms it', async () => {
    render();

    buttonWith('Copiar')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith('@llave123');
    expect(buttonWith('Copiado')).not.toBeNull();
  });

  it('says when the key could not be copied', async () => {
    render();
    writeText.mockRejectedValue(new Error('denied'));

    buttonWith('Copiar')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(buttonWith('No se pudo copiar')).not.toBeNull();
  });

  it('offers sending the QR to the customer but not yet', () => {
    render();

    expect(buttonWith('Enviar al cliente')?.disabled).toBe(true);
  });

  it('is bigger when it is the main content', () => {
    render('large');

    expect(element().querySelector('.qr--large')).not.toBeNull();
  });
});
