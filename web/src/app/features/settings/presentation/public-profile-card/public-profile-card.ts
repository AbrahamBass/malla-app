import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzUploadModule, NzUploadXHRArgs } from 'ng-zorro-antd/upload';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { PublicProfileState } from '../../application/public-profile-state';
import { ALLOWED_PHOTO_TYPES } from '../../domain/find-photo-rejection';
import { PhotoDirection } from '../../domain/move-photo';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_PHOTOS,
  MAX_SPORT_LENGTH,
  MAX_SPORTS,
  ProfilePhoto,
  PublicProfile,
  PublicProfileDraft,
  WHATSAPP_PATTERN,
} from '../../domain/public-profile';
import {
  MISSING_LABELS,
  SPORT_SUGGESTIONS,
  STATUS_COLORS,
  STATUS_LABELS,
} from './public-profile-labels';
import { sportsValidator } from './sports-validator';

@Component({
  selector: 'app-public-profile-card',
  imports: [
    ReactiveFormsModule,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzSkeletonModule,
    NzSwitchModule,
    NzTagModule,
    NzUploadModule,
  ],
  templateUrl: './public-profile-card.html',
  styleUrl: './public-profile-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicProfileCard {
  protected readonly state = inject(PublicProfileState);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly maxDescription = MAX_DESCRIPTION_LENGTH;
  protected readonly maxPhotos = MAX_PHOTOS;
  protected readonly maxSports = MAX_SPORTS;
  protected readonly maxSportLength = MAX_SPORT_LENGTH;
  protected readonly acceptedTypes = ALLOWED_PHOTO_TYPES.join(',');
  protected readonly sportOptions = SPORT_SUGGESTIONS.map((sport) => ({
    label: sport,
    value: sport,
  }));
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusColors = STATUS_COLORS;
  protected readonly missingLabels = MISSING_LABELS;

  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly form = this.formBuilder.group({
    city: ['', Validators.required],
    department: [''],
    address: ['', Validators.required],
    latitude: [null as number | null],
    longitude: [null as number | null],
    description: ['', [Validators.required, Validators.maxLength(MAX_DESCRIPTION_LENGTH)]],
    sports: this.formBuilder.control<string[]>([], sportsValidator),
    whatsapp: ['', [Validators.required, Validators.pattern(WHATSAPP_PATTERN)]],
    isListed: [true],
  });

  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });
  protected readonly isUnderReview = computed(
    () => this.state.profile()?.status === 'pending_review',
  );
  protected readonly isAwaitingSubmission = computed(() => {
    const status = this.state.profile()?.status;
    return status === 'draft' || status === 'rejected';
  });
  protected readonly isAtPhotoLimit = computed(() => this.state.photos().length >= MAX_PHOTOS);

  constructor() {
    void this.state.load().then(() => this.fillForm());
  }

  protected readonly uploadRequest = (item: NzUploadXHRArgs): Subscription => {
    void this.sendPhoto(item);
    return new Subscription();
  };

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      return;
    }
    if (await this.state.save(this.toDraft())) {
      this.form.markAsPristine();
    }
  }

  protected submit(): Promise<boolean> {
    return this.state.submit();
  }

  protected move(photo: ProfilePhoto, direction: PhotoDirection): Promise<boolean> {
    return this.state.reorderPhoto(photo.id, direction);
  }

  protected async removePhoto(photo: ProfilePhoto): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Eliminar esta foto?',
      message: 'La foto dejará de mostrarse en tu perfil público.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.state.removePhoto(photo.id);
    }
  }

  private async sendPhoto(item: NzUploadXHRArgs): Promise<void> {
    const file = item.postFile;
    const isUploaded = file instanceof File && (await this.state.uploadPhoto(file));
    if (isUploaded) {
      item.onSuccess?.(null, item.file, null);
    } else {
      item.onError?.(null, item.file);
    }
  }

  private fillForm(): void {
    const profile = this.state.profile();
    if (profile) {
      this.form.reset(this.toFormValue(profile));
    }
  }

  private toFormValue(profile: PublicProfile) {
    return {
      city: profile.city,
      department: profile.department ?? '',
      address: profile.address,
      latitude: profile.latitude,
      longitude: profile.longitude,
      description: profile.description,
      sports: [...profile.sports],
      whatsapp: profile.whatsapp,
      isListed: profile.isListed,
    };
  }

  private toDraft(): PublicProfileDraft {
    const value = this.form.getRawValue();
    return {
      ...value,
      city: value.city.trim(),
      department: value.department.trim() || null,
      address: value.address.trim(),
      description: value.description.trim(),
    };
  }
}
