import { HttpErrorResponse } from '@angular/common/http';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { toRejectedChange } from '../../../core/http/to-rejected-change';
import { PROFILE_INCOMPLETE, ProfileIncompleteError } from '../domain/profile-incomplete-error';

function readMissing(error: HttpErrorResponse): readonly string[] {
  const missing: unknown = error.error?.missing;
  return Array.isArray(missing) ? missing.filter((item) => typeof item === 'string') : [];
}

export function toProfileFailure(error: unknown): RejectedChangeError {
  if (error instanceof HttpErrorResponse && error.error?.code === PROFILE_INCOMPLETE) {
    return new ProfileIncompleteError(readMissing(error));
  }
  return toRejectedChange(error);
}
