import { RejectedChangeError } from '../../../core/http/rejected-change-error';

export const INSTRUCTOR_INCOMPLETE = 'INSTRUCTOR_INCOMPLETE';

export class InstructorIncompleteError extends RejectedChangeError {
  constructor(readonly missing: readonly string[]) {
    super(INSTRUCTOR_INCOMPLETE);
  }
}
