import { inject, Injectable } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Instructor } from '../domain/instructor';
import { InstructorRepository } from '../domain/instructor-repository';
import { findPhotoRejection } from '../domain/photo-rules';

@Injectable()
export class UploadInstructorPhoto {
  private readonly repository = inject(InstructorRepository);

  async execute(id: string, file: File): Promise<Instructor> {
    const rejection = findPhotoRejection(file);
    if (rejection !== null) {
      throw new RejectedChangeError(rejection);
    }
    await this.repository.uploadPhoto(id, file);
    return this.repository.get(id);
  }
}
