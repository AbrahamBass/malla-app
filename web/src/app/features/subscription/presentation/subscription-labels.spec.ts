import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import { aBlockedSubscription, aPaidSubscription, aSubscription } from '../testing/a-subscription';
import {
  describeAccess,
  describeBlock,
  describeFacts,
  describeSubscriptionFailure,
} from './subscription-labels';

describe('subscription labels', () => {
  beforeAll(() => registerLocaleData(es));

  describe('describeAccess', () => {
    it('tags a trial in blue', () => {
      expect(describeAccess(aSubscription())).toEqual({ label: 'Prueba gratis', color: 'blue' });
    });

    it('tags a paid month in green', () => {
      expect(describeAccess(aPaidSubscription())).toEqual({ label: 'Al día', color: 'green' });
    });

    it('tags the grace period in orange', () => {
      const grace = aSubscription({ access: 'grace' });

      expect(describeAccess(grace)).toEqual({ label: 'Pago pendiente', color: 'orange' });
    });

    it.each([
      ['unpaid', 'Vencida'],
      ['suspended', 'Suspendida'],
      ['canceled', 'Cancelada'],
    ] as const)('tags a block for %s in red as %s', (blockReason, label) => {
      expect(describeAccess(aBlockedSubscription({ blockReason }))).toEqual({
        label,
        color: 'red',
      });
    });

    it('tags a block without a reason as expired', () => {
      expect(describeAccess(aBlockedSubscription({ blockReason: null })).label).toBe('Vencida');
    });
  });

  describe('describeBlock', () => {
    it.each([
      ['unpaid', 'Tu suscripción está vencida'],
      ['suspended', 'Tu suscripción está suspendida'],
      ['canceled', 'Tu suscripción está cancelada'],
    ] as const)('headlines a block for %s', (blockReason, headline) => {
      expect(describeBlock(aBlockedSubscription({ blockReason }))).toBe(headline);
    });

    it('headlines a block without a reason as expired', () => {
      expect(describeBlock(aBlockedSubscription({ blockReason: null }))).toBe(
        'Tu suscripción está vencida',
      );
    });
  });

  describe('describeFacts', () => {
    it('gives the trial end date and the days left', () => {
      expect(describeFacts(aSubscription({ daysLeft: 10 }))).toEqual([
        { label: 'Prueba gratis hasta', value: '16 de enero de 2026' },
        { label: 'Días restantes', value: '10 días' },
      ]);
    });

    it('gives the paid until date and the days left', () => {
      expect(describeFacts(aPaidSubscription({ daysLeft: 1 }))).toEqual([
        { label: 'Pagada hasta', value: '16 de febrero de 2026' },
        { label: 'Días restantes', value: '1 día' },
      ]);
    });

    it('gives the expiry, the day access stops and the days to pay in the grace period', () => {
      expect(describeFacts(aSubscription({ access: 'grace', daysLeft: 3 }))).toEqual([
        { label: 'Venció el', value: '16 de enero de 2026' },
        { label: 'Acceso hasta', value: '21 de enero de 2026' },
        { label: 'Días para pagar', value: '3 días' },
      ]);
    });

    it('gives the expiry and the day access stopped when blocked', () => {
      expect(describeFacts(aBlockedSubscription())).toEqual([
        { label: 'Venció el', value: '16 de enero de 2026' },
        { label: 'Sin acceso desde', value: '21 de enero de 2026' },
      ]);
    });

    it('leaves out the dates the API did not give', () => {
      const facts = describeFacts(aSubscription({ validUntil: null, daysLeft: 4 }));

      expect(facts).toEqual([{ label: 'Días restantes', value: '4 días' }]);
    });
  });

  describe('describeSubscriptionFailure', () => {
    it.each([
      ['SUBSCRIPTION_NOT_RENEWABLE', 'Ya pagaste el próximo mes'],
      ['SUBSCRIPTION_SUSPENDED', 'Tu suscripción está suspendida'],
      ['SUBSCRIPTION_CANCELED', 'Tu suscripción está cancelada'],
      ['AMOUNT_NOT_CHARGEABLE', 'No se puede cobrar la mensualidad'],
      ['PAYMENT_PROVIDER_ERROR', 'No fue posible generar el cobro'],
      ['PLATFORM_PAYMENTS_NOT_CONFIGURED', 'todavía no están disponibles'],
    ])('explains %s', (code, expected) => {
      expect(describeSubscriptionFailure(code)).toContain(expected);
    });

    it('falls back to a generic message for an unknown code', () => {
      expect(describeSubscriptionFailure('UNKNOWN')).toBe(
        'No fue posible completar la acción. Intenta de nuevo.',
      );
    });
  });
});
