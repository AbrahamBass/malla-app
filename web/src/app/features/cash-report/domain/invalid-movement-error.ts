export type InvalidMovementReason = 'concept' | 'amount' | 'category' | 'date';

export class InvalidMovementError extends Error {
  constructor(readonly reason: InvalidMovementReason) {
    super(`The movement has an invalid ${reason}`);
    this.name = 'InvalidMovementError';
  }
}
