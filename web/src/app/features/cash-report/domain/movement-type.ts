export const MOVEMENT_TYPES = ['income', 'expense'] as const;

export type MovementType = (typeof MOVEMENT_TYPES)[number];
