import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { PAYMENT_POLICY_ROWS } from '../settings-preview';
import { PaymentPolicyCard } from './payment-policy-card';

describe('PaymentPolicyCard', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentPolicyCard],
      providers: [provideNzIconsTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(PaymentPolicyCard);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('renders the policy name and percentage fields', () => {
    expect(element.querySelector('#policy-name')).not.toBeNull();
    expect(element.querySelector('#policy-percentage')).not.toBeNull();
  });

  it('offers a create button', () => {
    expect(element.querySelector('button[type="submit"]')?.textContent?.trim()).toBe(
      'Crear política',
    );
  });

  it('lists the existing policies', () => {
    const rows = element.querySelectorAll('tbody tr');

    expect(rows.length).toBe(PAYMENT_POLICY_ROWS.length);
    expect(rows[0].textContent).toContain(PAYMENT_POLICY_ROWS[0].name);
    expect(rows[0].textContent).toContain(`${PAYMENT_POLICY_ROWS[0].percentage}%`);
  });
});
