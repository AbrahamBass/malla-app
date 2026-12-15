import { HttpErrorResponse } from '@angular/common/http';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { toRejectedChange } from '../../../core/http/to-rejected-change';
import {
  INSTRUCTOR_INCOMPLETE,
  InstructorIncompleteError,
} from '../domain/instructor-incomplete-error';

function readMissing(error: HttpErrorResponse): readonly string[] {
  const missing: unknown = error.error?.missing;
  return Array.isArray(missing) ? missing.filter((item) => typeof item === 'string') : [];
}

export function toInstructorFailure(error: unknown): RejectedChangeError {
  if (error instanceof HttpErrorResponse && error.error?.code === INSTRUCTOR_INCOMPLETE) {
    return new InstructorIncompleteError(readMissing(error));
  }
  return toRejectedChange(error);
}
