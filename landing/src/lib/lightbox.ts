/** Wraps an index into 0..length-1 (works for negative steps). */
export function wrapIndex(index: number, length: number): number {
  return length <= 0 ? 0 : ((index % length) + length) % length;
}
