export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

export class IdempotencyKeys {
  private readonly pending = new Map<string, string>();

  keyFor(body: unknown): string {
    const signature = JSON.stringify(body);
    const key = this.pending.get(signature) ?? crypto.randomUUID();
    this.pending.set(signature, key);
    return key;
  }

  settle(body: unknown): void {
    this.pending.delete(JSON.stringify(body));
  }
}
