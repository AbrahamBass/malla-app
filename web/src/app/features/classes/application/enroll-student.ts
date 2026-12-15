import { inject, Injectable } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { ClassRepository } from '../domain/class-repository';
import { findEnrollmentIssue, NewEnrollment, normalizeEnrollment } from '../domain/new-enrollment';

@Injectable()
export class EnrollStudent {
  private readonly repository = inject(ClassRepository);

  async execute(enrollment: NewEnrollment): Promise<void> {
    const issue = findEnrollmentIssue(enrollment);
    if (issue !== null) {
      throw new RejectedChangeError(issue);
    }
    return this.repository.enroll(normalizeEnrollment(enrollment));
  }
}
