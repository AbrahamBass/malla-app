import { inject, Injectable } from '@angular/core';
import { ClassRepository } from '../domain/class-repository';

@Injectable()
export class CancelEnrollment {
  private readonly repository = inject(ClassRepository);

  execute(id: string): Promise<void> {
    return this.repository.cancelEnrollment(id);
  }
}
