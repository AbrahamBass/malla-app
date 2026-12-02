const MESSAGES: Readonly<Record<string, string>> = {
  CANNOT_REMOVE_YOURSELF: 'No puedes eliminar tu propio usuario.',
  DUPLICATE: 'Ya existe un registro con ese nombre.',
  PAST_DATE: 'No se permiten fechas pasadas.',
  POLICY_IN_USE: 'Hay canchas que usan esta política.',
  RATE_OVERLAP: 'Ya existe una tarifa en ese horario.',
  USERNAME_TAKEN: 'El usuario ya existe.',
};

export function describeFailure(code: string): string {
  return MESSAGES[code] ?? 'No fue posible completar la acción. Intenta de nuevo.';
}
