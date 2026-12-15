import { describeFailure } from '../../../shared/ui/change-failure-messages';

const MESSAGES: Readonly<Record<string, string>> = {
  ALREADY_ENROLLED: 'El alumno ya está inscrito en esta clase.',
  BIO_TOO_LONG: 'La descripción corta admite máximo 240 caracteres.',
  CATEGORY_REQUIRED: 'Escribe la categoría deportiva del profe.',
  CLASS_FULL: 'La clase ya no tiene cupos disponibles.',
  CLASS_OFFER_MISMATCH:
    'En ese horario ya hay una clase con otra modalidad. Elige otra opción o cambia el horario.',
  CUSTOMER_NOT_FOUND: 'Es un alumno nuevo: escribe su nombre para registrarlo.',
  INSTRUCTOR_INCOMPLETE: 'Al profe aún le faltan datos para activarse. Revisa la lista.',
  INSTRUCTOR_NOT_FOUND: 'El profe no existe o está inactivo.',
  INVALID_CAPACITY: 'Las clases grupales admiten de 2 a 12 cupos y las individuales 1.',
  INVALID_PRICE: 'El precio debe estar entre $ 1 y $ 100.000.000.',
  INVALID_RANGE: 'La hora de inicio debe ser menor que la hora de fin.',
  NAME_REQUIRED: 'Escribe el nombre del profe.',
  NAME_TOO_LONG: 'El nombre admite máximo 120 caracteres.',
  OFFER_NOT_FOUND: 'La modalidad elegida ya no existe.',
  OVERLAPPING_WINDOWS: 'Hay franjas que se cruzan en un mismo día.',
  PHONE_INVALID: 'Escribe un teléfono válido, por ejemplo 300 123 4567.',
  PHOTO_REQUIRED:
    'La foto es obligatoria mientras el profe esté activo. Reemplázala en lugar de quitarla.',
};

export function describeClassFailure(code: string): string {
  return MESSAGES[code] ?? describeFailure(code);
}
