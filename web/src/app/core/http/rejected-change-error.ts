export class RejectedChangeError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
