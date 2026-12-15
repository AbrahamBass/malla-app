import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { ImageOwner, maxImagesOf } from '../domain/image-owner';
import { ProfileIncompleteError } from '../domain/profile-incomplete-error';
import { ProfileImage, PublicProfile, PublicProfileDraft } from '../domain/public-profile';
import { imagesOf, withImages } from '../domain/public-profile-images';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { anImage, aPublicProfile } from './a-public-profile';

const MIN_DESCRIPTION_LENGTH = 20;

export class FakePublicProfileRepository extends PublicProfileRepository {
  isDown = false;
  rejection: string | null = null;
  readonly uploads: { owner: ImageOwner; file: File }[] = [];
  readonly removals: string[] = [];
  readonly reorders: { owner: ImageOwner; ids: readonly string[] }[] = [];
  readonly saved: PublicProfileDraft[] = [];
  private profile: PublicProfile;
  private nextImage = 1;

  constructor(initial: PublicProfile = aPublicProfile()) {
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
    this.saved.push(draft);
    const evaluated = this.evaluated({ ...this.profile, ...draft });
    if (draft.isPublished && !evaluated.canPublish) {
      throw new ProfileIncompleteError(evaluated.missing);
    }
    this.profile = {
      ...evaluated,
      publicUrl: draft.isPublished ? `https://malla.test/${evaluated.slug}` : null,
    };
    return this.profile;
  }

  async setCourtVisible(courtId: string, isVisible: boolean): Promise<PublicProfile> {
    this.ensureUp();
    this.ensureAccepted();
    const courts = this.profile.courts.map((court) =>
      court.courtId === courtId ? { ...court, showOnLanding: isVisible } : court,
    );
    this.profile = this.evaluated({ ...this.profile, courts });
    return this.profile;
  }

  async uploadImage(owner: ImageOwner, file: File): Promise<ProfileImage> {
    this.ensureUp();
    this.ensureAccepted();
    const images = imagesOf(this.profile, owner);
    if (images.length >= maxImagesOf(owner)) {
      throw new RejectedChangeError('IMAGE_LIMIT');
    }
    this.uploads.push({ owner, file });
    const image = anImage({ id: `new-image-${this.nextImage++}`, position: images.length });
    this.profile = this.evaluated(withImages(this.profile, owner, [...images, image]));
    return image;
  }

  async removeImage(id: string): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.removals.push(id);
    const remaining = (images: readonly ProfileImage[]) =>
      images.filter((image) => image.id !== id);
    this.profile = this.evaluated({
      ...this.profile,
      centerPhotos: remaining(this.profile.centerPhotos),
      courts: this.profile.courts.map((court) => ({ ...court, photos: remaining(court.photos) })),
    });
  }

  async reorderImages(owner: ImageOwner, ids: readonly string[]): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.reorders.push({ owner, ids });
  }

  private evaluated(profile: PublicProfile): PublicProfile {
    const missing = this.findMissing(profile);
    return { ...profile, missing, canPublish: missing.length === 0 };
  }

  private findMissing(profile: PublicProfile): string[] {
    const shownCourts = profile.courts.filter((court) => court.showOnLanding);
    const checks: readonly [string, boolean][] = [
      ['Escribe la ciudad de tu centro.', profile.city === ''],
      ['Escribe la dirección de tu centro.', profile.address === ''],
      [
        'Escribe una descripción de al menos 20 caracteres.',
        profile.description.length < MIN_DESCRIPTION_LENGTH,
      ],
      ['Escribe el WhatsApp del agente.', profile.whatsapp === ''],
      ['Agrega al menos una foto del centro.', profile.centerPhotos.length === 0],
      ['Muestra al menos una cancha en la web.', shownCourts.length === 0],
    ];
    const missingPhotos = shownCourts
      .filter((court) => court.photos.length === 0)
      .map((court) => `Agrega una foto a la cancha ${court.name}.`);
    return [
      ...checks.filter(([, isMissing]) => isMissing).map(([message]) => message),
      ...missingPhotos,
    ];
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
