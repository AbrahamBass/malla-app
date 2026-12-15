import { inject, Injectable } from '@angular/core';
import { Instructor } from '../domain/instructor';
import { InstructorRepository } from '../domain/instructor-repository';

@Injectable()
export class ListInstructors {
  private readonly repository = inject(InstructorRepository);

  execute(): Promise<readonly Instructor[]> {
    return this.repository.list();
  }
}
