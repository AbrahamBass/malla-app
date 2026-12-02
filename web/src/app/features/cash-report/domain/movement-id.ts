const PREFIX = 'movement-';

export function createMovementId(sequence: number): string {
  return `${PREFIX}${sequence}`;
}

export function movementSequence(id: string): number {
  return Number(id.slice(PREFIX.length));
}

export function nextMovementId(ids: readonly string[]): string {
  const highest = ids.reduce((max, id) => Math.max(max, movementSequence(id)), 0);
  return createMovementId(highest + 1);
}
