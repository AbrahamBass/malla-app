export type NotVoidableReason =
  'not_found' | 'booking_origin' | 'already_voided' | 'missing_reason';

export class MovementNotVoidableError extends Error {
  constructor(readonly reason: NotVoidableReason) {
    super(`The movement cannot be voided: ${reason}`);
    this.name = 'MovementNotVoidableError';
  }
}
