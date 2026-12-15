import { MovementSource } from '../domain/cash-movement';
import { MovementCategory } from '../domain/movement-category';
import { MovementType } from '../domain/movement-type';
import { PaymentMethod } from '../domain/payment-method';

export const TYPE_LABELS: Readonly<Record<MovementType, string>> = {
  income: 'Ingreso',
  expense: 'Egreso',
};

export const METHOD_LABELS: Readonly<Record<PaymentMethod, string>> = {
  cash: 'Efectivo',
  card_terminal: 'Datáfono',
  transfer: 'Transferencia',
  other: 'Otro',
};

export const CATEGORY_LABELS: Readonly<Record<MovementCategory, string>> = {
  booking: 'Reservas',
  class: 'Clases',
  sales: 'Ventas',
  other_income: 'Otros ingresos',
  payroll: 'Nómina',
  supplies: 'Insumos',
  utilities: 'Servicios públicos',
  rent: 'Arriendo',
  maintenance: 'Mantenimiento',
  other_expense: 'Otros egresos',
};

export const SOURCE_LABELS: Readonly<Record<MovementSource, string>> = {
  manual: 'Manual',
  booking: 'Reserva',
};
