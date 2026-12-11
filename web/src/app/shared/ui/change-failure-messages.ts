const MESSAGES: Readonly<Record<string, string>> = {
  BOOKING_NOT_STARTED: 'La reserva todavía no ha empezado.',
  ALREADY_VOIDED: 'El movimiento ya estaba anulado.',
  CANNOT_REMOVE_YOURSELF: 'No puedes eliminar tu propio usuario.',
  DUPLICATE: 'Ya existe un registro con ese nombre.',
  PAST_DATE: 'No se permiten fechas pasadas.',
  POLICY_IN_USE: 'Hay canchas que usan esta política.',
  PAYMENT_TOO_HIGH: 'El pago supera el total de la reserva.',
  RATE_OVERLAP: 'Ya existe una tarifa en ese horario.',
  TIME_CONFLICT: 'Ese horario ya no está disponible.',
  USERNAME_TAKEN: 'El usuario ya existe.',
};

export function describeFailure(code: string): string {
  return MESSAGES[code] ?? 'No fue posible completar la acción. Intenta de nuevo.';
}
