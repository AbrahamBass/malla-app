import { PublicProfile } from './public-profile';

export function canRequestReview(profile: PublicProfile): boolean {
  const isEditableStatus = profile.status === 'draft' || profile.status === 'rejected';
  return isEditableStatus && profile.canSubmit;
}
