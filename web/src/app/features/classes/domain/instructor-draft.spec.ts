import { InstructorDraft } from './instructor';
import { findDraftIssue, normalizeDraft } from './instructor-draft';

function aDraft(changes: Partial<InstructorDraft> = {}): InstructorDraft {
  return {
    name: 'Carlos Peña',
    bio: 'Diez años de experiencia',
    category: 'Pádel',
    isActive: false,
    ...changes,
  };
}

describe('normalizeDraft', () => {
  it('trims the text fields', () => {
    expect(normalizeDraft(aDraft({ name: '  Ana ', bio: ' Hola ', category: ' Pádel  ' }))).toEqual(
      aDraft({ name: 'Ana', bio: 'Hola', category: 'Pádel' }),
    );
  });
});

describe('findDraftIssue', () => {
  it('accepts a complete draft', () => {
    expect(findDraftIssue(aDraft())).toBeNull();
  });

  it('accepts an empty bio', () => {
    expect(findDraftIssue(aDraft({ bio: '' }))).toBeNull();
  });

  it('requires a name that is not only spaces', () => {
    expect(findDraftIssue(aDraft({ name: '   ' }))).toBe('NAME_REQUIRED');
  });

  it('limits the name to 120 characters', () => {
    expect(findDraftIssue(aDraft({ name: 'a'.repeat(120) }))).toBeNull();
    expect(findDraftIssue(aDraft({ name: 'a'.repeat(121) }))).toBe('NAME_TOO_LONG');
  });

  it('requires a category', () => {
    expect(findDraftIssue(aDraft({ category: ' ' }))).toBe('CATEGORY_REQUIRED');
  });

  it('limits the bio to 240 characters', () => {
    expect(findDraftIssue(aDraft({ bio: 'a'.repeat(240) }))).toBeNull();
    expect(findDraftIssue(aDraft({ bio: 'a'.repeat(241) }))).toBe('BIO_TOO_LONG');
  });
});
