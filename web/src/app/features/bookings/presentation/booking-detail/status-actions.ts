import { StatusChange } from '../../domain/booking-actions';

export interface StatusAction {
  readonly label: string;
  readonly question: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly tone: 'danger' | 'warning';
  readonly isDanger: boolean;
  readonly isPrimary: boolean;
}

export const STATUS_ACTIONS: Record<StatusChange, StatusAction> = {
  confirmed: {
    label: 'Confirmar reserva',
    question: '¿Confirmar esta reserva?',
    message: 'La cancha quedará reservada para el cliente.',
    confirmLabel: 'Confirmar',
    tone: 'warning',
    isDanger: false,
    isPrimary: true,
  },
  completed: {
    label: 'Asistió · Finalizar',
    question: '¿Finalizar la reserva?',
    message: 'Se registra que el cliente asistió y la reserva queda completada.',
    confirmLabel: 'Finalizar',
    tone: 'warning',
    isDanger: false,
    isPrimary: true,
  },
  no_show: {
    label: 'No asistió',
    question: '¿Marcar como no asistió?',
    message: 'Se registra que el cliente no se presentó a la reserva.',
    confirmLabel: 'Confirmar',
    tone: 'danger',
    isDanger: true,
    isPrimary: false,
  },
  cancelled: {
    label: 'Cancelar reserva',
    question: '¿Cancelar esta reserva?',
    message: 'El horario volverá a quedar disponible.',
    confirmLabel: 'Cancelar reserva',
    tone: 'danger',
    isDanger: true,
    isPrimary: false,
  },
};
