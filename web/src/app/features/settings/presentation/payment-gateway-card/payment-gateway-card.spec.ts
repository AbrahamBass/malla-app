import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideSettingsTesting } from '../../testing/provide-settings-testing';
import { PaymentGatewayCard } from './payment-gateway-card';

describe('PaymentGatewayCard', () => {
  let fixture: ComponentFixture<PaymentGatewayCard>;
  let element: HTMLElement;

  const input = (id: string) => element.querySelector<HTMLInputElement>(`#${id}`);

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [PaymentGatewayCard],
      providers: provideSettingsTesting(),
    });
    fixture = TestBed.createComponent(PaymentGatewayCard);
    element = fixture.nativeElement;
    await settle();
  });

  it('shows the configured account', () => {
    expect(input('gateway-email')?.value).toBe('club@example.com');
  });

  it('shows the webhook once the account is saved', async () => {
    const password = element.querySelector('#gateway-password') as HTMLInputElement;
    password.value = 'secret';
    password.dispatchEvent(new Event('input'));
    await settle();

    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await settle();

    expect(input('gateway-key')?.value).toBe('hook-key');
    expect(input('gateway-password')?.value).toBe('');
  });
});
