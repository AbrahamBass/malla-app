import { inject, Injectable } from '@angular/core';
import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassAvailability } from '../domain/class-availability';
import { ClassRepository } from '../domain/class-repository';

@Injectable()
export class GetClassAvailability {
  private readonly repository = inject(ClassRepository);

  execute(instructorId: string, date: IsoDate): Promise<ClassAvailability> {
    return this.repository.availability(instructorId, date);
  }
}
