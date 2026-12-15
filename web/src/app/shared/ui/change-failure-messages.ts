const MESSAGES: Readonly<Record<string, string>> = {
  BOOKING_NOT_PAID: 'La reserva debe estar pagada por completo para finalizarla.',
  BOOKING_NOT_PAYABLE: 'La reserva ya no admite pagos.',
  BOOKING_NOT_STARTED: 'La reserva todavía no ha empezado.',
  AMOUNT_NOT_CHARGEABLE:
    'La transferencia debe ser de mínimo $ 10.000 y no puede superar el límite del proveedor de pagos.',
  ALREADY_VOIDED: 'El movimiento ya estaba anulado.',
  CANNOT_REMOVE_YOURSELF: 'No puedes eliminar tu propio usuario.',
  DUPLICATE: 'Ya existe un registro con ese nombre.',
  IMAGE_INVALID: 'La imagen no es válida. Usa una foto JPG, PNG o WebP.',
  IMAGE_LIMIT: 'Llegaste al máximo de fotos de esta galería.',
  IMAGE_STORE_UNAVAILABLE:
    'No fue posible guardar la foto en este momento. Intenta de nuevo en unos minutos.',
  IMAGE_TOO_LARGE: 'Cada foto debe pesar máximo 5 MB.',
  INVALID_WEBHOOK_URL: 'La dirección debe ser una URL completa que empiece por http:// o https://.',
  INVALID_METHOD: 'El método de pago no es válido.',
  PROFILE_INCOMPLETE: 'Aún faltan datos para publicar tu centro. Revisa la lista.',
  PAST_DATE: 'No se permiten fechas pasadas.',
  PAYMENTS_NOT_CONFIGURED:
    'Los pagos por transferencia no están configurados. Revisa la configuración de pagos.',
  PAYMENT_PROVIDER_ERROR: 'No fue posible generar el cobro. Intenta de nuevo en unos minutos.',
  PAYMENT_PROVIDER_REJECTED: 'Factus Pay rechazó el cobro. Revisa el valor e intenta de nuevo.',
  POLICY_IN_USE: 'Hay canchas que usan esta política.',
  PAYMENT_TOO_HIGH: 'El pago supera el saldo pendiente de la reserva.',
  RATE_OVERLAP: 'Ya existe una tarifa en ese horario.',
  TIME_CONFLICT: 'Ese horario ya no está disponible.',
  USERNAME_TAKEN: 'El usuario ya existe.',
};

export function describeFailure(code: string): string {
  return MESSAGES[code] ?? 'No fue posible completar la acción. Intenta de nuevo.';
}
