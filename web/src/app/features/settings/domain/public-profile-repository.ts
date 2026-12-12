import { ProfilePhoto, PublicProfile, PublicProfileDraft } from './public-profile';

export abstract class PublicProfileRepository {
  abstract get(): Promise<PublicProfile>;
  abstract save(draft: PublicProfileDraft): Promise<PublicProfile>;
  abstract submit(): Promise<PublicProfile>;
  abstract uploadPhoto(file: File): Promise<ProfilePhoto>;
  abstract removePhoto(id: string): Promise<void>;
  abstract reorderPhotos(ids: readonly string[]): Promise<void>;
}
