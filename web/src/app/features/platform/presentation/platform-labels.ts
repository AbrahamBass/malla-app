import { describeFailure } from '../../../shared/ui/change-failure-messages';
import { BusinessListing } from '../domain/business';
import { AccessLabel } from '../domain/business-access';
import { BusinessEventType } from '../domain/business-event';
import { BusinessInvoiceMethod, BusinessInvoiceStatus } from '../domain/business-invoice';
import { QuickFilter } from '../domain/business-filter';

export interface TagLabel {
  readonly label: string;
  readonly color: string;
}

export const ACCESS_TAGS: Readonly<Record<AccessLabel, TagLabel>> = {
  trial: { label: 'Prueba', color: 'blue' },
  active: { label: 'Activo', color: 'green' },
  grace: { label: 'En gracia', color: 'orange' },
  blocked: { label: 'Bloqueado', color: 'red' },
  suspended: { label: 'Suspendido', color: 'magenta' },
  canceled: { label: 'Cancelado', color: 'default' },
};

export const LISTING_TAGS: Readonly<Record<BusinessListing, TagLabel>> = {
  not_published: { label: 'Sin publicar', color: 'default' },
  published: { label: 'Publicada', color: 'green' },
  hidden: { label: 'Oculta', color: 'red' },
};

export const QUICK_FILTERS: readonly { readonly value: QuickFilter; readonly label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'grace', label: 'En gracia' },
  { value: 'blocked', label: 'Bloqueados' },
];

export const EVENT_LABELS: Readonly<Record<BusinessEventType, TagLabel>> = {
  trial_started: { label: 'Prueba iniciada', color: 'blue' },
  trial_extended: { label: 'Prueba extendida', color: 'blue' },
  suspended: { label: 'Negocio suspendido', color: 'red' },
  reactivated: { label: 'Negocio reactivado', color: 'green' },
  canceled: { label: 'Negocio cancelado', color: 'gray' },
  payment_applied: { label: 'Pago aplicado', color: 'green' },
  manual_payment: { label: 'Pago manual registrado', color: 'green' },
  duplicate_payment: { label: 'Pago duplicado: revisar y devolver a mano', color: 'red' },
  short_payment: { label: 'Pago incompleto: revisar a mano', color: 'red' },
  invoice_created: { label: 'Factura creada', color: 'gray' },
};

export const INVOICE_STATUS_TAGS: Readonly<Record<BusinessInvoiceStatus, TagLabel>> = {
  pending: { label: 'Pendiente', color: 'gold' },
  paid: { label: 'Pagada', color: 'green' },
  void: { label: 'Anulada', color: 'default' },
};

export const INVOICE_METHOD_LABELS: Readonly<Record<BusinessInvoiceMethod, string>> = {
  factus: 'Factus Pay',
  manual: 'Pago manual',
};

const FAILURE_MESSAGES: Readonly<Record<string, string>> = {
  USERNAME_TAKEN: 'Ese usuario ya existe. Elige otro.',
  TRIAL_OVER: 'Este negocio ya pagó: su prueba no se puede extender.',
  NOT_ACTIVE: 'El negocio no está activo, por eso no se puede suspender.',
  NOT_SUSPENDED: 'El negocio no está suspendido, por eso no se puede reactivar.',
  SUBSCRIPTION_NOT_RENEWABLE:
    'El negocio ya pagó el próximo mes. No hace falta registrar otro pago.',
  SUBSCRIPTION_CANCELED: 'La suscripción del negocio está cancelada.',
};

export function describePlatformFailure(code: string): string {
  return FAILURE_MESSAGES[code] ?? describeFailure(code);
}
