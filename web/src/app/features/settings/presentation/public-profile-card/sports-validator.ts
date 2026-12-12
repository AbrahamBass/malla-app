import { AbstractControl, ValidationErrors } from '@angular/forms';
import { MAX_SPORT_LENGTH, MAX_SPORTS } from '../../domain/public-profile';

export function sportsValidator(
  control: AbstractControl<readonly string[]>,
): ValidationErrors | null {
  const sports = control.value;
  if (sports.length < 1 || sports.length > MAX_SPORTS) {
    return { sportsCount: true };
  }
  return sports.some((sport) => sport.length > MAX_SPORT_LENGTH) ? { sportLength: true } : null;
}
