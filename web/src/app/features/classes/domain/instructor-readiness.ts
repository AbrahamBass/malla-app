import { Instructor } from './instructor';

export function isReadyToActivate(instructor: Instructor): boolean {
  return instructor.missing.length === 0;
}

export function pendingRequirements(instructor: Instructor): readonly string[] {
  return instructor.isActive ? [] : instructor.missing;
}

export function activeInstructors(instructors: readonly Instructor[]): readonly Instructor[] {
  return instructors.filter((instructor) => instructor.isActive);
}

export function activeOffers(instructor: Instructor): Instructor['offers'] {
  return instructor.offers.filter((offer) => offer.isActive);
}
