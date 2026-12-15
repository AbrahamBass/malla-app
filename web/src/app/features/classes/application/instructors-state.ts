import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Instructor, InstructorDraft, InstructorSchedule, OfferDraft } from '../domain/instructor';
import { InstructorIncompleteError } from '../domain/instructor-incomplete-error';
import { activeInstructors } from '../domain/instructor-readiness';
import { CreateInstructor } from './create-instructor';
import { ListInstructors } from './list-instructors';
import { SaveInstructorOffers } from './save-instructor-offers';
import { SaveInstructorSchedule } from './save-instructor-schedule';
import { UpdateInstructor } from './update-instructor';
import { UploadInstructorPhoto } from './upload-instructor-photo';

export type InstructorSection = 'create' | 'data' | 'photo' | 'schedule' | 'offers';

export interface SectionFailure {
  readonly section: InstructorSection;
  readonly code: string;
  readonly missing: readonly string[];
}

@Injectable()
export class InstructorsState {
  private readonly listInstructors = inject(ListInstructors);
  private readonly createInstructor = inject(CreateInstructor);
  private readonly updateInstructor = inject(UpdateInstructor);
  private readonly saveInstructorSchedule = inject(SaveInstructorSchedule);
  private readonly saveInstructorOffers = inject(SaveInstructorOffers);
  private readonly uploadInstructorPhoto = inject(UploadInstructorPhoto);
  private readonly list = signal<readonly Instructor[]>([]);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly saving = signal<InstructorSection | null>(null);
  private readonly sectionFailure = signal<SectionFailure | null>(null);

  readonly items = this.list.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly hasFailed = this.failed.asReadonly();
  readonly savingSection = this.saving.asReadonly();
  readonly failure = this.sectionFailure.asReadonly();
  readonly active = computed(() => activeInstructors(this.list()));

  async load(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      this.list.set(await this.listInstructors.execute());
    } catch {
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  byId(id: string | null): Instructor | null {
    return this.list().find((instructor) => instructor.id === id) ?? null;
  }

  create(draft: InstructorDraft): Promise<boolean> {
    return this.attempt('create', null, () => this.createInstructor.execute(draft));
  }

  update(id: string, draft: InstructorDraft): Promise<boolean> {
    return this.attempt('data', id, () => this.updateInstructor.execute(id, draft));
  }

  saveSchedule(id: string, schedule: InstructorSchedule): Promise<boolean> {
    return this.attempt('schedule', id, () => this.saveInstructorSchedule.execute(id, schedule));
  }

  saveOffers(id: string, offers: readonly OfferDraft[]): Promise<boolean> {
    return this.attempt('offers', id, () => this.saveInstructorOffers.execute(id, offers));
  }

  uploadPhoto(id: string, file: File): Promise<boolean> {
    return this.attempt('photo', id, () => this.uploadInstructorPhoto.execute(id, file));
  }

  clearFailure(): void {
    this.sectionFailure.set(null);
  }

  private async attempt(
    section: InstructorSection,
    id: string | null,
    change: () => Promise<Instructor>,
  ): Promise<boolean> {
    this.saving.set(section);
    this.sectionFailure.set(null);
    try {
      this.replace(await change());
      return true;
    } catch (error) {
      this.reportFailure(section, id, error);
      return false;
    } finally {
      this.saving.set(null);
    }
  }

  private replace(instructor: Instructor): void {
    const isKnown = this.list().some((current) => current.id === instructor.id);
    this.list.update((items) =>
      isKnown
        ? items.map((current) => (current.id === instructor.id ? instructor : current))
        : [...items, instructor],
    );
  }

  private reportFailure(section: InstructorSection, id: string | null, error: unknown): void {
    const code = error instanceof RejectedChangeError ? error.code : 'UNKNOWN';
    const missing = error instanceof InstructorIncompleteError ? error.missing : [];
    this.sectionFailure.set({ section, code, missing });
    if (error instanceof InstructorIncompleteError) {
      this.list.update((items) =>
        items.map((current) => (current.id === id ? { ...current, missing } : current)),
      );
    }
  }
}
