import { inject, Injectable } from '@angular/core';
import { ClassRepository } from '../domain/class-repository';
import { ClassSession } from '../domain/class-session';
import { WeekRange } from '../domain/class-week';

@Injectable()
export class ListClassSessions {
  private readonly repository = inject(ClassRepository);

  execute(range: WeekRange): Promise<readonly ClassSession[]> {
    return this.repository.listSessions(range);
  }
}
