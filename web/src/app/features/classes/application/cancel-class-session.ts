import { inject, Injectable } from '@angular/core';
import { ClassRepository } from '../domain/class-repository';

@Injectable()
export class CancelClassSession {
  private readonly repository = inject(ClassRepository);

  execute(id: string): Promise<void> {
    return this.repository.cancelSession(id);
  }
}
