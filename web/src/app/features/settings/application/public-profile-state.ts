import { computed, inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { findImageRejection } from '../domain/find-image-rejection';
import { ImageOwner, ownerKey } from '../domain/image-owner';
import { ImageDirection, moveImage } from '../domain/move-image';
import { ProfileIncompleteError } from '../domain/profile-incomplete-error';
import { ProfileImage, PublicProfile, PublicProfileDraft } from '../domain/public-profile';
import { imagesOf, withImages } from '../domain/public-profile-images';
import { PublicProfileRepository } from '../domain/public-profile-repository';

export interface UploadProgress {
  readonly done: number;
  readonly total: number;
}

export interface ImageFailure {
  readonly ownerKey: string;
  readonly code: string;
}

@Injectable()
export class PublicProfileState {
  private readonly repository = inject(PublicProfileRepository);
  private readonly current = signal<PublicProfile | null>(null);
  private readonly failureCode = signal<string | null>(null);
  private readonly currentImageFailure = signal<ImageFailure | null>(null);
  private readonly loading = signal(false);
  private readonly saving = signal(false);
  private readonly changing = signal(false);
  private readonly uploads = signal<Readonly<Record<string, UploadProgress>>>({});

  readonly profile = this.current.asReadonly();
  readonly failure = this.failureCode.asReadonly();
  readonly imageFailure = this.currentImageFailure.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isChanging = this.changing.asReadonly();
  readonly isUploading = computed(() => Object.keys(this.uploads()).length > 0);

  imagesOf(owner: ImageOwner): readonly ProfileImage[] {
    return imagesOf(this.current(), owner);
  }

  uploadProgress(owner: ImageOwner): UploadProgress | null {
    return this.uploads()[ownerKey(owner)] ?? null;
  }

  load(): Promise<boolean> {
    return this.attempt(this.loading, async () => {
      this.current.set(await this.repository.get());
    });
  }

  save(draft: PublicProfileDraft): Promise<boolean> {
    return this.attempt(this.saving, async () => {
      this.current.set(await this.repository.save(draft));
    });
  }

  setCourtVisible(courtId: string, isVisible: boolean): Promise<boolean> {
    return this.attempt(this.changing, async () => {
      this.current.set(await this.repository.setCourtVisible(courtId, isVisible));
    });
  }

  async uploadImages(owner: ImageOwner, files: readonly File[]): Promise<boolean> {
    this.currentImageFailure.set(null);
    this.markUploadProgress(owner, { done: 0, total: files.length });
    try {
      for (const file of files) {
        await this.uploadImage(owner, file);
        this.markUploadProgress(owner, { done: this.doneOf(owner) + 1, total: files.length });
      }
      return true;
    } catch (error) {
      this.reportImageFailure(owner, error);
      return false;
    } finally {
      this.clearUploadProgress(owner);
    }
  }

  removeImage(owner: ImageOwner, id: string): Promise<boolean> {
    return this.attemptImageChange(owner, async () => {
      await this.repository.removeImage(id);
      this.current.set(await this.repository.get());
    });
  }

  moveImage(owner: ImageOwner, id: string, direction: ImageDirection): Promise<boolean> {
    return this.attemptImageChange(owner, async () => {
      const profile = this.current();
      if (profile === null) {
        return;
      }
      const images = imagesOf(profile, owner);
      const reordered = moveImage(images, id, direction);
      if (reordered === images) {
        return;
      }
      await this.repository.reorderImages(
        owner,
        reordered.map((image) => image.id),
      );
      this.current.set(withImages(profile, owner, reordered));
    });
  }

  private async uploadImage(owner: ImageOwner, file: File): Promise<void> {
    const rejection = findImageRejection(file, owner, this.imagesOf(owner).length);
    if (rejection) {
      throw new RejectedChangeError(rejection);
    }
    await this.repository.uploadImage(owner, file);
    this.current.set(await this.repository.get());
  }

  private async attempt(
    flag: { set(value: boolean): void },
    change: () => Promise<void>,
  ): Promise<boolean> {
    flag.set(true);
    this.failureCode.set(null);
    try {
      await change();
      return true;
    } catch (error) {
      this.reportFailure(error);
      return false;
    } finally {
      flag.set(false);
    }
  }

  private async attemptImageChange(
    owner: ImageOwner,
    change: () => Promise<void>,
  ): Promise<boolean> {
    this.changing.set(true);
    this.currentImageFailure.set(null);
    try {
      await change();
      return true;
    } catch (error) {
      this.reportImageFailure(owner, error);
      return false;
    } finally {
      this.changing.set(false);
    }
  }

  private reportFailure(error: unknown): void {
    this.failureCode.set(this.codeOf(error));
    const profile = this.current();
    if (error instanceof ProfileIncompleteError && profile !== null) {
      this.current.set({ ...profile, canPublish: false, missing: error.missing });
    }
  }

  private reportImageFailure(owner: ImageOwner, error: unknown): void {
    this.currentImageFailure.set({ ownerKey: ownerKey(owner), code: this.codeOf(error) });
  }

  private markUploadProgress(owner: ImageOwner, progress: UploadProgress): void {
    this.uploads.update((uploads) => ({ ...uploads, [ownerKey(owner)]: progress }));
  }

  private clearUploadProgress(owner: ImageOwner): void {
    this.uploads.update((uploads) => {
      const { [ownerKey(owner)]: _finished, ...rest } = uploads;
      return rest;
    });
  }

  private doneOf(owner: ImageOwner): number {
    return this.uploadProgress(owner)?.done ?? 0;
  }

  private codeOf(error: unknown): string {
    return error instanceof RejectedChangeError ? error.code : 'UNKNOWN';
  }
}
