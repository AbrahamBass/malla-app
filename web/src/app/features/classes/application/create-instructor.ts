import { inject, Injectable } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Instructor, InstructorDraft } from '../domain/instructor';
import { findDraftIssue, normalizeDraft } from '../domain/instructor-draft';
import { InstructorRepository } from '../domain/instructor-repository';

@Injectable()
export class CreateInstructor {
  private readonly repository = inject(InstructorRepository);

  async execute(draft: InstructorDraft): Promise<Instructor> {
    const issue = findDraftIssue(draft);
    if (issue !== null) {
      throw new RejectedChangeError(issue);
    }
    return this.repository.create({ ...normalizeDraft(draft), isActive: false });
  }
}
