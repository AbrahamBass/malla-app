import { Business } from './business';
import { BusinessEvent } from './business-event';
import { BusinessInvoice } from './business-invoice';

export interface BusinessDetail {
  readonly business: Business;
  readonly events: readonly BusinessEvent[];
  readonly invoices: readonly BusinessInvoice[];
}
