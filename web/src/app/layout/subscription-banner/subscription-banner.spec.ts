import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Session } from '../../core/session/session';
import { aSession } from '../../core/session/testing';
import { SubscriptionNotice, SubscriptionNoticeData } from '../../core/subscription-notice';
import { FakeSubscriptionNotice } from '../../core/testing/fake-subscription-notice';
import { provideUiTesting } from '../../shared/testing/provide-ui-testing';
import { SubscriptionBanner } from './subscription-banner';

describe('SubscriptionBanner', () => {
  let fixture: ComponentFixture<SubscriptionBanner>;
  let element: HTMLElement;
  let notice: FakeSubscriptionNotice;

  const alert = (): HTMLElement | null => element.querySelector('nz-alert');
  const payButton = (): HTMLAnchorElement | null => element.querySelector('a[nz-button]');
  const trialEnding: SubscriptionNoticeData = {
    kind: 'trial_ending',
    daysLeft: 3,
    deadline: '2026-01-16T12:00:00Z',
    canPay: true,
  };

  async function render(
    role: 'admin' | 'receptionist',
    current: SubscriptionNoticeData | null,
  ): Promise<void> {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [SubscriptionBanner],
      providers: [
        provideRouter([]),
        ...provideUiTesting(),
        { provide: SubscriptionNotice, useClass: FakeSubscriptionNotice },
      ],
    });
    TestBed.inject(Session).start(aSession(role));
    notice = TestBed.inject(SubscriptionNotice) as FakeSubscriptionNotice;
    notice.notice.set(current);
    fixture = TestBed.createComponent(SubscriptionBanner);
    element = fixture.nativeElement;
    await settle();
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => sessionStorage.clear());

  it('shows nothing without a notice', async () => {
    await render('admin', null);

    expect(alert()).toBeNull();
  });

  it('tells an administrator how many days the trial has left', async () => {
    await render('admin', trialEnding);

    expect(alert()?.textContent).toContain('Tu prueba termina en 3 días');
  });

  it('gives an administrator a pay button that opens the subscription', async () => {
    await render('admin', trialEnding);

    expect(payButton()?.textContent?.trim()).toBe('Pagar');
    expect(payButton()?.getAttribute('href')).toBe('/subscription');
  });

  it('shows no pay button when nothing can be paid', async () => {
    await render('admin', { ...trialEnding, canPay: false });

    expect(payButton()).toBeNull();
  });

  it('asks a receptionist to tell the administrator', async () => {
    await render('receptionist', trialEnding);

    expect(alert()?.textContent).toContain('Avísale al administrador');
  });

  it('never gives a receptionist a pay button', async () => {
    await render('receptionist', trialEnding);

    expect(payButton()).toBeNull();
  });

  it('warns about the grace period with the date access stops', async () => {
    await render('admin', {
      kind: 'grace',
      daysLeft: 4,
      deadline: '2026-01-21T12:00:00Z',
      canPay: true,
    });

    expect(alert()?.textContent).toContain(
      'Tu mensualidad venció. Paga antes del 21 de enero para no perder el acceso',
    );
    expect(element.querySelector('.ant-alert-warning')).not.toBeNull();
  });

  it('asks to renew a paid month about to expire', async () => {
    await render('admin', { ...trialEnding, kind: 'renewal_due', daysLeft: 2 });

    expect(alert()?.textContent).toContain('Tu mensualidad vence en 2 días');
    expect(element.querySelector('.ant-alert-info')).not.toBeNull();
  });

  it('appears and disappears as the notice changes', async () => {
    await render('admin', null);

    notice.notice.set(trialEnding);
    await settle();
    expect(alert()).not.toBeNull();

    notice.notice.set(null);
    await settle();
    expect(alert()).toBeNull();
  });
});
