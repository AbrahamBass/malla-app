import {
  Instructor,
  InstructorDraft,
  InstructorPhoto,
  InstructorSchedule,
  OfferDraft,
} from './instructor';

export abstract class InstructorRepository {
  abstract list(): Promise<readonly Instructor[]>;
  abstract get(id: string): Promise<Instructor>;
  abstract create(draft: InstructorDraft): Promise<Instructor>;
  abstract update(id: string, draft: InstructorDraft): Promise<Instructor>;
  abstract saveSchedule(id: string, schedule: InstructorSchedule): Promise<Instructor>;
  abstract saveOffers(id: string, offers: readonly OfferDraft[]): Promise<Instructor>;
  abstract uploadPhoto(id: string, file: File): Promise<InstructorPhoto>;
}
