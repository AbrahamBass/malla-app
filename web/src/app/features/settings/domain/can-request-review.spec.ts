import { aPublicProfile } from '../testing/a-public-profile';
import { canRequestReview } from './can-request-review';

describe('canRequestReview', () => {
  it('allows a complete draft', () => {
    expect(canRequestReview(aPublicProfile({ status: 'draft', canSubmit: true }))).toBe(true);
  });

  it('allows a complete rejected profile', () => {
    expect(canRequestReview(aPublicProfile({ status: 'rejected', canSubmit: true }))).toBe(true);
  });

  it('refuses an incomplete draft', () => {
    expect(canRequestReview(aPublicProfile({ status: 'draft', canSubmit: false }))).toBe(false);
  });

  it('refuses a profile already in review', () => {
    expect(canRequestReview(aPublicProfile({ status: 'pending_review', canSubmit: true }))).toBe(
      false,
    );
  });

  it('refuses a published profile', () => {
    expect(canRequestReview(aPublicProfile({ status: 'published', canSubmit: true }))).toBe(false);
  });
});
