import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { canRequestReview } from '../domain/can-request-review';
import { findPhotoRejection } from '../domain/find-photo-rejection';
import { movePhoto, PhotoDirection } from '../domain/move-photo';
import { ProfilePhoto, PublicProfile, PublicProfileDraft } from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';

const NO_PHOTOS: readonly ProfilePhoto[] = [];

@Injectable()
export class PublicProfileState {
  private readonly repository = inject(PublicProfileRepository);
  private readonly current = signal<PublicProfile | null>(null);
  private readonly failureCode = signal<string | null>(null);
  private readonly saving = signal(false);
  private readonly loading = signal(false);
  private readonly pendingUploads = signal(0);

  readonly profile = this.current.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isUploading = computed(() => this.pendingUploads() > 0);
  readonly photos = computed(() => this.current()?.photos ?? NO_PHOTOS);
  readonly canRequestReview = computed(() => {
    const profile = this.current();
    return profile !== null && canRequestReview(profile);
  });

  async load(): Promise<boolean> {
    this.loading.set(true);
    const isLoaded = await this.attempt(async () => {
      this.current.set(await this.repository.get());
    });
    this.loading.set(false);
    return isLoaded;
  }

  save(draft: PublicProfileDraft): Promise<boolean> {
    return this.attempt(async () => {
      this.current.set(await this.repository.save(draft));
    });
  }

  submit(): Promise<boolean> {
    return this.attempt(async () => {
      this.current.set(await this.repository.submit());
    });
  }

  removePhoto(id: string): Promise<boolean> {
    return this.attempt(async () => {
      await this.repository.removePhoto(id);
      this.current.set(await this.repository.get());
    });
  }

  reorderPhoto(id: string, direction: PhotoDirection): Promise<boolean> {
    return this.attempt(async () => {
      const profile = this.current();
      if (!profile) {
        return;
      }
      const photos = movePhoto(profile.photos, id, direction);
      if (photos === profile.photos) {
        return;
      }
      await this.repository.reorderPhotos(photos.map((photo) => photo.id));
      this.current.set({ ...profile, photos });
    });
  }

  async uploadPhoto(file: File): Promise<boolean> {
    this.failureCode.set(null);
    const rejection = findPhotoRejection(file, this.photos().length + this.pendingUploads());
    if (rejection) {
      this.failureCode.set(rejection);
      return false;
    }
    this.pendingUploads.update((count) => count + 1);
    try {
      await this.repository.uploadPhoto(file);
      this.current.set(await this.repository.get());
      return true;
    } catch (error) {
      this.failureCode.set(this.codeOf(error));
      return false;
    } finally {
      this.pendingUploads.update((count) => count - 1);
    }
  }

  private async attempt(change: () => Promise<void>): Promise<boolean> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await change();
      return true;
    } catch (error) {
      this.failureCode.set(this.codeOf(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  private codeOf(error: unknown): string {
    return error instanceof RejectedChangeError ? error.code : 'UNKNOWN';
  }
}
