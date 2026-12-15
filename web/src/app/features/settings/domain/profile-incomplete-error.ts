import { RejectedChangeError } from '../../../core/http/rejected-change-error';

export const PROFILE_INCOMPLETE = 'PROFILE_INCOMPLETE';

export class ProfileIncompleteError extends RejectedChangeError {
  constructor(readonly missing: readonly string[]) {
    super(PROFILE_INCOMPLETE);
  }
}
