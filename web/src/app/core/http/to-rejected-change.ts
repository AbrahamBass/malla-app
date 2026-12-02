import { HttpErrorResponse } from '@angular/common/http';
import { RejectedChangeError } from './rejected-change-error';

export function toRejectedChange(error: unknown): RejectedChangeError {
  const code = error instanceof HttpErrorResponse ? error.error?.code : undefined;
  return new RejectedChangeError(typeof code === 'string' ? code : 'UNKNOWN');
}

export async function rejectingChanges<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw toRejectedChange(error);
  }
}
