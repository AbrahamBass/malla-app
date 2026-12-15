import {
  InstructorDraft,
  MAX_BIO_LENGTH,
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
} from './instructor';

export type DraftIssue = 'NAME_REQUIRED' | 'NAME_TOO_LONG' | 'CATEGORY_REQUIRED' | 'BIO_TOO_LONG';

export function normalizeDraft(draft: InstructorDraft): InstructorDraft {
  return {
    ...draft,
    name: draft.name.trim(),
    bio: draft.bio.trim(),
    category: draft.category.trim(),
  };
}

export function findDraftIssue(draft: InstructorDraft): DraftIssue | null {
  const { name, bio, category } = normalizeDraft(draft);
  if (name === '') {
    return 'NAME_REQUIRED';
  }
  if (name.length > MAX_NAME_LENGTH) {
    return 'NAME_TOO_LONG';
  }
  if (category === '' || category.length > MAX_CATEGORY_LENGTH) {
    return 'CATEGORY_REQUIRED';
  }
  return bio.length > MAX_BIO_LENGTH ? 'BIO_TOO_LONG' : null;
}
