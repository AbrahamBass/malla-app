import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import {
  MissingRequirement,
  ProfilePhoto,
  PublicProfile,
  PublicProfileDraft,
} from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { aPhoto, anEmptyPublicProfile } from './a-public-profile';

export class FakePublicProfileRepository extends PublicProfileRepository {
  isDown = false;
  rejection: string | null = null;
  uploads: File[] = [];
  reorders: (readonly string[])[] = [];
  private profile: PublicProfile;
  private nextPhoto = 1;

  constructor(initial: PublicProfile = anEmptyPublicProfile()) {
    super();
    this.profile = initial;
  }

  async get(): Promise<PublicProfile> {
    this.ensureUp();
    return this.profile;
  }

  async save(draft: PublicProfileDraft): Promise<PublicProfile> {
    this.ensureUp();
    this.ensureAccepted();
    this.profile = this.evaluated({ ...this.profile, ...draft });
    return this.profile;
  }

  async submit(): Promise<PublicProfile> {
    this.ensureUp();
    this.ensureAccepted();
    if (!this.profile.canSubmit) {
      throw new RejectedChangeError('PROFILE_INCOMPLETE');
    }
    this.profile = { ...this.profile, status: 'pending_review', rejectionReason: null };
    return this.profile;
  }

  async uploadPhoto(file: File): Promise<ProfilePhoto> {
    this.ensureUp();
    this.ensureAccepted();
    this.uploads.push(file);
    const photo = aPhoto({
      id: `new-photo-${this.nextPhoto++}`,
      position: this.profile.photos.length,
    });
    this.profile = this.evaluated({ ...this.profile, photos: [...this.profile.photos, photo] });
    return photo;
  }

  async removePhoto(id: string): Promise<void> {
    this.ensureUp();
    const photos = this.profile.photos.filter((photo) => photo.id !== id);
    this.profile = this.evaluated({ ...this.profile, photos });
  }

  async reorderPhotos(ids: readonly string[]): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.reorders.push(ids);
  }

  private evaluated(profile: PublicProfile): PublicProfile {
    const missing = this.findMissing(profile);
    return { ...profile, missing, canSubmit: missing.length === 0 };
  }

  private findMissing(profile: PublicProfile): MissingRequirement[] {
    const checks: readonly [MissingRequirement, boolean][] = [
      ['city', profile.city === ''],
      ['address', profile.address === ''],
      ['description', profile.description === ''],
      ['whatsapp', profile.whatsapp === ''],
      ['sport', profile.sports.length === 0],
      ['photo', profile.photos.length === 0],
    ];
    return checks.filter(([, isMissing]) => isMissing).map(([requirement]) => requirement);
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
