import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { copyText } from '../../../../shared/ui/copy-text';
import { PublicProfileState } from '../../application/public-profile-state';
import { CENTER_OWNER, courtOwner } from '../../domain/image-owner';
import { canShowCourt, canToggleListing } from '../../domain/listing-rules';
import {
  CourtListing,
  MAX_ADDRESS_LENGTH,
  MAX_CITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  PublicProfile,
  PublicProfileDraft,
  WHATSAPP_PATTERN,
} from '../../domain/public-profile';
import { ImageGallery } from '../image-gallery/image-gallery';

type CopyState = 'idle' | 'copied' | 'failed';

const COPY_LABELS: Readonly<Record<CopyState, string>> = {
  idle: 'Copiar enlace',
  copied: 'Copiado',
  failed: 'No se pudo copiar',
};

@Component({
  selector: 'app-public-profile-card',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzSkeletonModule,
    NzSwitchModule,
    NzTagModule,
    ImageGallery,
  ],
  templateUrl: './public-profile-card.html',
  styleUrl: './public-profile-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicProfileCard {
  protected readonly state = inject(PublicProfileState);
  private readonly copyState = signal<CopyState>('idle');

  protected readonly centerOwner = CENTER_OWNER;
  protected readonly courtOwner = courtOwner;
  protected readonly canShowCourt = canShowCourt;
  protected readonly maxCity = MAX_CITY_LENGTH;
  protected readonly maxAddress = MAX_ADDRESS_LENGTH;
  protected readonly maxDescription = MAX_DESCRIPTION_LENGTH;
  protected readonly isPublished = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    city: ['', Validators.maxLength(MAX_CITY_LENGTH)],
    address: ['', Validators.maxLength(MAX_ADDRESS_LENGTH)],
    description: ['', Validators.maxLength(MAX_DESCRIPTION_LENGTH)],
    whatsapp: ['', Validators.pattern(WHATSAPP_PATTERN)],
  });
  protected readonly copyLabel = computed(() => COPY_LABELS[this.copyState()]);
  protected readonly canToggleListing = computed(() => {
    const profile = this.state.profile();
    return profile !== null && canToggleListing(profile);
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load().then(() => this.fillForm());
  }

  protected toggleListing(): void {
    if (!this.canToggleListing()) {
      return;
    }
    this.isPublished.update((isOn) => !isOn);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      return;
    }
    this.copyState.set('idle');
    if (await this.state.save(this.toDraft())) {
      this.fillForm();
    } else {
      this.isPublished.set(this.state.profile()?.isPublished ?? false);
    }
  }

  protected toggleCourt(court: CourtListing): Promise<boolean> {
    return this.state.setCourtVisible(court.courtId, !court.showOnLanding);
  }

  protected async copyLink(url: string): Promise<void> {
    try {
      await copyText(url);
      this.copyState.set('copied');
    } catch {
      this.copyState.set('failed');
    }
  }

  private fillForm(): void {
    const profile = this.state.profile();
    if (profile) {
      this.form.reset(this.toFormValue(profile));
      this.isPublished.set(profile.isPublished);
    }
  }

  private toFormValue(profile: PublicProfile) {
    return {
      city: profile.city,
      address: profile.address,
      description: profile.description,
      whatsapp: profile.whatsapp,
    };
  }

  private toDraft(): PublicProfileDraft {
    const value = this.form.getRawValue();
    return {
      city: value.city.trim(),
      address: value.address.trim(),
      description: value.description.trim(),
      whatsapp: value.whatsapp.trim(),
      isPublished: this.isPublished(),
    };
  }
}
