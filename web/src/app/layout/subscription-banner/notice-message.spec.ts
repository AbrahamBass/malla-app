import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import { SubscriptionNoticeData } from '../../core/subscription-notice';
import { describeNotice } from './notice-message';

describe('describeNotice', () => {
  const notice = (overrides: Partial<SubscriptionNoticeData>): SubscriptionNoticeData => ({
    kind: 'trial_ending',
    daysLeft: 3,
    deadline: '2026-01-16T12:00:00Z',
    canPay: true,
    ...overrides,
  });

  beforeAll(() => registerLocaleData(es));

  it('tells an administrator how many days the trial has left', () => {
    expect(describeNotice(notice({ daysLeft: 3 }), true).text).toBe('Tu prueba termina en 3 días');
  });

  it('writes the last trial day in the singular', () => {
    expect(describeNotice(notice({ daysLeft: 1 }), true).text).toBe('Tu prueba termina en 1 día');
  });

  it('says the trial ends today on its last day', () => {
    expect(describeNotice(notice({ daysLeft: 0 }), true).text).toBe('Tu prueba termina hoy');
  });

  it('tells an administrator when the paid month is about to expire', () => {
    const renewal = notice({ kind: 'renewal_due', daysLeft: 4 });

    expect(describeNotice(renewal, true).text).toBe('Tu mensualidad vence en 4 días');
  });

  it('says the paid month expires today on its last day', () => {
    const renewal = notice({ kind: 'renewal_due', daysLeft: 0 });

    expect(describeNotice(renewal, true).text).toBe('Tu mensualidad vence hoy');
  });

  it('gives the date the access stops during the grace period', () => {
    const grace = notice({ kind: 'grace', deadline: '2026-01-21T12:00:00Z' });

    expect(describeNotice(grace, true).text).toBe(
      'Tu mensualidad venció. Paga antes del 21 de enero para no perder el acceso',
    );
  });

  it('asks to pay soon in the grace period without a date', () => {
    const grace = notice({ kind: 'grace', deadline: null });

    expect(describeNotice(grace, true).text).toBe(
      'Tu mensualidad venció. Paga pronto para no perder el acceso',
    );
  });

  it('asks a receptionist to tell the administrator', () => {
    expect(describeNotice(notice({ daysLeft: 3 }), false).text).toBe(
      'Tu prueba termina en 3 días. Avísale al administrador para que realice el pago.',
    );
  });

  it('does not ask a receptionist to tell anyone when nothing can be paid', () => {
    expect(describeNotice(notice({ daysLeft: 3, canPay: false }), false).text).toBe(
      'Tu prueba termina en 3 días',
    );
  });

  it('offers the payment to an administrator who can pay', () => {
    expect(describeNotice(notice({}), true).hasPayAction).toBe(true);
  });

  it('offers no payment to an administrator when nothing can be paid', () => {
    expect(describeNotice(notice({ canPay: false }), true).hasPayAction).toBe(false);
  });

  it('never offers the payment to a receptionist', () => {
    expect(describeNotice(notice({}), false).hasPayAction).toBe(false);
  });

  it.each([
    ['trial_ending', 'info'],
    ['renewal_due', 'info'],
    ['grace', 'warning'],
  ] as const)('shows a %s notice as %s', (kind, type) => {
    expect(describeNotice(notice({ kind }), true).type).toBe(type);
  });
});
