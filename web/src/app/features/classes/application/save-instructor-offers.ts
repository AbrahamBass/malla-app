import { inject, Injectable } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Instructor, OfferDraft } from '../domain/instructor';
import { InstructorRepository } from '../domain/instructor-repository';
import { findOfferProblem } from '../domain/offer-rules';

@Injectable()
export class SaveInstructorOffers {
  private readonly repository = inject(InstructorRepository);

  async execute(id: string, offers: readonly OfferDraft[]): Promise<Instructor> {
    const problem = findOfferProblem(offers);
    if (problem !== null) {
      throw new RejectedChangeError(problem.issue);
    }
    return this.repository.saveOffers(id, offers);
  }
}
