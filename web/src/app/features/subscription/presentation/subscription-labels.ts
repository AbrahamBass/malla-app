import { describeFailure } from '../../../shared/ui/change-failure-messages';
import { formatDays, formatFullDay } from '../../../shared/ui/format-date';
import { InvoiceMethod, InvoiceStatus } from '../domain/invoice';
import { BlockReason, Subscription } from '../domain/subscription';

export interface AccessLabel {
  readonly label: string;
  readonly color: string;
}

export interface FactRow {
  readonly label: string;
  readonly value: string;
}

const BLOCKED_LABELS: Readonly<Record<BlockReason, AccessLabel>> = {
  unpaid: { label: 'Vencida', color: 'red' },
  suspended: { label: 'Suspendida', color: 'red' },
  canceled: { label: 'Cancelada', color: 'red' },
};

const BLOCKED_HEADLINES: Readonly<Record<BlockReason, string>> = {
  unpaid: 'Tu suscripción está vencida',
  suspended: 'Tu suscripción está suspendida',
  canceled: 'Tu suscripción está cancelada',
};

export const INVOICE_STATUS_LABELS: Readonly<Record<InvoiceStatus, AccessLabel>> = {
  pending: { label: 'Pendiente', color: 'gold' },
  paid: { label: 'Pagada', color: 'green' },
  void: { label: 'Anulada', color: 'default' },
};

export const INVOICE_METHOD_LABELS: Readonly<Record<InvoiceMethod, string>> = {
  factus: 'Factus Pay',
  manual: 'Pago manual',
};

const FAILURE_MESSAGES: Readonly<Record<string, string>> = {
  SUBSCRIPTION_NOT_RENEWABLE: 'Ya pagaste el próximo mes. No hace falta pagar de nuevo.',
  SUBSCRIPTION_SUSPENDED: 'Tu suscripción está suspendida. Contáctanos para reactivarla.',
  SUBSCRIPTION_CANCELED: 'Tu suscripción está cancelada. Contáctanos para reactivarla.',
  AMOUNT_NOT_CHARGEABLE:
    'No se puede cobrar la mensualidad por este medio en este momento. Contáctanos.',
  PAYMENT_PROVIDER_ERROR:
    'No fue posible generar el cobro con el proveedor de pagos. Intenta de nuevo en unos minutos.',
  PLATFORM_PAYMENTS_NOT_CONFIGURED:
    'Los pagos de la suscripción todavía no están disponibles. Contáctanos.',
};

export function describeSubscriptionFailure(code: string): string {
  return FAILURE_MESSAGES[code] ?? describeFailure(code);
}

export function describeAccess(subscription: Subscription): AccessLabel {
  switch (subscription.access) {
    case 'trial':
      return { label: 'Prueba gratis', color: 'blue' };
    case 'paid':
      return { label: 'Al día', color: 'green' };
    case 'grace':
      return { label: 'Pago pendiente', color: 'orange' };
    case 'blocked':
      return BLOCKED_LABELS[subscription.blockReason ?? 'unpaid'];
  }
}

export function describeBlock(subscription: Subscription): string {
  return BLOCKED_HEADLINES[subscription.blockReason ?? 'unpaid'];
}

export function describeFacts(subscription: Subscription): readonly FactRow[] {
  const { validUntil, blockedAt, daysLeft } = subscription;
  switch (subscription.access) {
    case 'trial':
      return [...dateFact('Prueba gratis hasta', validUntil), dayFact('Días restantes', daysLeft)];
    case 'paid':
      return [...dateFact('Pagada hasta', validUntil), dayFact('Días restantes', daysLeft)];
    case 'grace':
      return [
        ...dateFact('Venció el', validUntil),
        ...dateFact('Acceso hasta', blockedAt),
        dayFact('Días para pagar', daysLeft),
      ];
    case 'blocked':
      return [...dateFact('Venció el', validUntil), ...dateFact('Sin acceso desde', blockedAt)];
  }
}

function dateFact(label: string, isoDate: string | null): readonly FactRow[] {
  return isoDate === null ? [] : [{ label, value: formatFullDay(isoDate) }];
}

function dayFact(label: string, count: number): FactRow {
  return { label, value: formatDays(count) };
}
