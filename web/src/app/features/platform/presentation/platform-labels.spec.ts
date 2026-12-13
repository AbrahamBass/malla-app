import { AccessLabel } from '../domain/business-access';
import { BusinessEventType } from '../domain/business-event';
import {
  ACCESS_TAGS,
  describePlatformFailure,
  EVENT_LABELS,
  INVOICE_METHOD_LABELS,
  INVOICE_STATUS_TAGS,
  QUICK_FILTERS,
} from './platform-labels';

describe('platform labels', () => {
  it.each([
    ['trial', 'Prueba', 'blue'],
    ['active', 'Activo', 'green'],
    ['grace', 'En gracia', 'orange'],
    ['blocked', 'Bloqueado', 'red'],
    ['suspended', 'Suspendido', 'magenta'],
    ['canceled', 'Cancelado', 'default'],
  ] as readonly (readonly [AccessLabel, string, string])[])(
    'tags %s as %s in %s',
    (access, label, color) => {
      expect(ACCESS_TAGS[access]).toEqual({ label, color });
    },
  );

  it('offers the quick filters in order', () => {
    expect(QUICK_FILTERS.map((filter) => filter.label)).toEqual([
      'Todos',
      'En gracia',
      'Bloqueados',
    ]);
  });

  it.each([
    ['trial_started', 'Prueba iniciada'],
    ['trial_extended', 'Prueba extendida'],
    ['suspended', 'Negocio suspendido'],
    ['reactivated', 'Negocio reactivado'],
    ['canceled', 'Negocio cancelado'],
    ['payment_applied', 'Pago aplicado'],
    ['manual_payment', 'Pago manual registrado'],
    ['duplicate_payment', 'Pago duplicado: revisar y devolver a mano'],
    ['short_payment', 'Pago incompleto: revisar a mano'],
    ['invoice_created', 'Factura creada'],
  ] as readonly (readonly [BusinessEventType, string])[])('labels the event %s', (type, label) => {
    expect(EVENT_LABELS[type].label).toBe(label);
  });

  it('paints the payments to review in red', () => {
    expect(EVENT_LABELS.duplicate_payment.color).toBe('red');
    expect(EVENT_LABELS.short_payment.color).toBe('red');
  });

  it('labels the invoice states and methods', () => {
    expect(INVOICE_STATUS_TAGS.paid.label).toBe('Pagada');
    expect(INVOICE_STATUS_TAGS.pending.label).toBe('Pendiente');
    expect(INVOICE_STATUS_TAGS.void.label).toBe('Anulada');
    expect(INVOICE_METHOD_LABELS.factus).toBe('Factus Pay');
    expect(INVOICE_METHOD_LABELS.manual).toBe('Pago manual');
  });

  it.each([
    ['USERNAME_TAKEN', 'Ese usuario ya existe'],
    ['TRIAL_OVER', 'ya pagó'],
    ['NOT_ACTIVE', 'no está activo'],
    ['NOT_SUSPENDED', 'no está suspendido'],
    ['SUBSCRIPTION_NOT_RENEWABLE', 'ya pagó el próximo mes'],
    ['SUBSCRIPTION_CANCELED', 'está cancelada'],
  ])('explains %s', (code, expected) => {
    expect(describePlatformFailure(code)).toContain(expected);
  });

  it('falls back to a generic message', () => {
    expect(describePlatformFailure('UNKNOWN')).toBe(
      'No fue posible completar la acción. Intenta de nuevo.',
    );
  });
});
