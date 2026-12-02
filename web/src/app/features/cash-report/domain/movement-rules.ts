export const MAX_CONCEPT_LENGTH = 80;
export const MAX_AMOUNT = 999_999_999;

export function isValidConcept(concept: string): boolean {
  const trimmed = concept.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_CONCEPT_LENGTH;
}

export function isValidAmount(amount: number | null): amount is number {
  return amount !== null && Number.isInteger(amount) && amount > 0 && amount <= MAX_AMOUNT;
}
