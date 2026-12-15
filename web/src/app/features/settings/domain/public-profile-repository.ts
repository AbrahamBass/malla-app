import { ImageOwner } from './image-owner';
import { ProfileImage, PublicProfile, PublicProfileDraft } from './public-profile';

export abstract class PublicProfileRepository {
  abstract get(): Promise<PublicProfile>;
  abstract save(draft: PublicProfileDraft): Promise<PublicProfile>;
  abstract setCourtVisible(courtId: string, isVisible: boolean): Promise<PublicProfile>;
  abstract uploadImage(owner: ImageOwner, file: File): Promise<ProfileImage>;
  abstract removeImage(id: string): Promise<void>;
  abstract reorderImages(owner: ImageOwner, ids: readonly string[]): Promise<void>;
}
