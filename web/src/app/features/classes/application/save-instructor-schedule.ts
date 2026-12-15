import { inject, Injectable } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Instructor, InstructorSchedule } from '../domain/instructor';
import { InstructorRepository } from '../domain/instructor-repository';
import { findWindowIssue, toWeekWindows } from '../domain/weekly-windows';

@Injectable()
export class SaveInstructorSchedule {
  private readonly repository = inject(InstructorRepository);

  async execute(id: string, schedule: InstructorSchedule): Promise<Instructor> {
    const issue = findWindowIssue(toWeekWindows(schedule.windows));
    if (issue !== null) {
      throw new RejectedChangeError(issue);
    }
    return this.repository.saveSchedule(id, schedule);
  }
}
