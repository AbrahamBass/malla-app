import { describeClassFailure } from './class-failure-messages';

describe('describeClassFailure', () => {
  it.each([
    ['TIME_CONFLICT', 'Ese horario ya no está disponible.'],
    ['CLASS_FULL', 'La clase ya no tiene cupos disponibles.'],
    ['ALREADY_ENROLLED', 'El alumno ya está inscrito en esta clase.'],
    ['CUSTOMER_NOT_FOUND', 'Es un alumno nuevo: escribe su nombre para registrarlo.'],
    ['IMAGE_TOO_LARGE', 'Cada foto debe pesar máximo 5 MB.'],
    ['IMAGE_INVALID', 'La imagen no es válida. Usa una foto JPG, PNG o WebP.'],
  ])('explains %s in Spanish', (code, message) => {
    expect(describeClassFailure(code)).toBe(message);
  });

  it.each([
    'INSTRUCTOR_NOT_FOUND',
    'OFFER_NOT_FOUND',
    'CLASS_OFFER_MISMATCH',
    'OVERLAPPING_WINDOWS',
    'INVALID_RANGE',
    'INVALID_CAPACITY',
    'INVALID_PRICE',
    'INSTRUCTOR_INCOMPLETE',
    'PHOTO_REQUIRED',
    'IMAGE_STORE_UNAVAILABLE',
    'NAME_REQUIRED',
    'PHONE_INVALID',
  ])('has a specific message for %s', (code) => {
    expect(describeClassFailure(code)).not.toContain('No fue posible completar la acción');
  });

  it('falls back to a generic message for an unknown code', () => {
    expect(describeClassFailure('WHATEVER')).toBe(
      'No fue posible completar la acción. Intenta de nuevo.',
    );
  });
});
