import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import {
  Instructor,
  InstructorDraft,
  InstructorPhoto,
  InstructorSchedule,
  OfferDraft,
} from '../domain/instructor';
import { InstructorIncompleteError } from '../domain/instructor-incomplete-error';
import { InstructorRepository } from '../domain/instructor-repository';
import { aPhoto, anIncompleteInstructor, anInstructor } from './builders';

export class FakeInstructorRepository extends InstructorRepository {
  isDown = false;
  rejection: string | null = null;
  readonly created: InstructorDraft[] = [];
  readonly updates: { id: string; draft: InstructorDraft }[] = [];
  readonly schedules: { id: string; schedule: InstructorSchedule }[] = [];
  readonly offerSaves: { id: string; offers: readonly OfferDraft[] }[] = [];
  readonly uploads: { id: string; file: File }[] = [];
  private instructors: Instructor[];
  private nextId = 1;

  constructor(initial: readonly Instructor[] = [anInstructor(), anIncompleteInstructor()]) {
    super();
    this.instructors = [...initial];
  }

  async list(): Promise<readonly Instructor[]> {
    this.ensureUp();
    return this.instructors;
  }

  async get(id: string): Promise<Instructor> {
    this.ensureUp();
    return this.find(id);
  }

  async create(draft: InstructorDraft): Promise<Instructor> {
    this.ensureUp();
    this.ensureAccepted();
    this.created.push(draft);
    const instructor = this.evaluated(
      anInstructor({
        id: `new-instructor-${this.nextId++}`,
        ...draft,
        isActive: false,
        photo: null,
        windows: [],
        offers: [],
      }),
    );
    this.instructors = [...this.instructors, instructor];
    return instructor;
  }

  async update(id: string, draft: InstructorDraft): Promise<Instructor> {
    this.ensureUp();
    this.ensureAccepted();
    this.updates.push({ id, draft });
    const updated = this.evaluated({ ...this.find(id), ...draft, isActive: false });
    if (draft.isActive && updated.missing.length > 0) {
      throw new InstructorIncompleteError(updated.missing);
    }
    return this.store({ ...updated, isActive: draft.isActive });
  }

  async saveSchedule(id: string, schedule: InstructorSchedule): Promise<Instructor> {
    this.ensureUp();
    this.ensureAccepted();
    this.schedules.push({ id, schedule });
    return this.store(this.evaluated({ ...this.find(id), ...schedule }));
  }

  async saveOffers(id: string, offers: readonly OfferDraft[]): Promise<Instructor> {
    this.ensureUp();
    this.ensureAccepted();
    this.offerSaves.push({ id, offers });
    const saved = offers.map((offer, index) => ({
      ...offer,
      id: offer.id ?? `new-offer-${this.nextId++}-${index}`,
    }));
    return this.store(this.evaluated({ ...this.find(id), offers: saved }));
  }

  async uploadPhoto(id: string, file: File): Promise<InstructorPhoto> {
    this.ensureUp();
    this.ensureAccepted();
    this.uploads.push({ id, file });
    const photo = aPhoto({ id: `new-photo-${this.nextId++}` });
    this.store(this.evaluated({ ...this.find(id), photo }));
    return photo;
  }

  private find(id: string): Instructor {
    const instructor = this.instructors.find((current) => current.id === id);
    if (instructor === undefined) {
      throw new RejectedChangeError('INSTRUCTOR_NOT_FOUND');
    }
    return instructor;
  }

  private store(instructor: Instructor): Instructor {
    this.instructors = this.instructors.map((current) =>
      current.id === instructor.id ? instructor : current,
    );
    return instructor;
  }

  private evaluated(instructor: Instructor): Instructor {
    const checks: readonly [string, boolean][] = [
      ['Agrega la foto del profe.', instructor.photo === null],
      ['Define al menos una franja semanal.', instructor.windows.length === 0],
      ['Crea al menos una modalidad activa.', !instructor.offers.some((offer) => offer.isActive)],
    ];
    const missing = checks.filter(([, isMissing]) => isMissing).map(([message]) => message);
    return { ...instructor, missing };
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
