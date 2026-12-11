import { StatusChange } from '../../domain/booking-actions';

export interface StatusAction {
  readonly label: string;
  readonly question: string;
  readonly isDanger: boolean;
}

export const STATUS_ACTIONS: Record<StatusChange, StatusAction> = {
  confirmed: { label: 'Confirmar reserva', question: '¿Confirmar esta reserva?', isDanger: false },
  completed: {
    label: 'Asistió · Finalizar',
    question: '¿El cliente asistió y se finaliza la reserva?',
    isDanger: false,
  },
  no_show: { label: 'No asistió', question: '¿Marcar que el cliente no asistió?', isDanger: true },
  cancelled: { label: 'Cancelar reserva', question: '¿Cancelar esta reserva?', isDanger: true },
};
