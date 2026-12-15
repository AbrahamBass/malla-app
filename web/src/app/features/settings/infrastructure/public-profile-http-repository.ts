import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ImageOwner } from '../domain/image-owner';
import { ProfileImage, PublicProfile, PublicProfileDraft } from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { PublicProfileDto } from './public-profile-dto';
import {
  toImageOrderBody,
  toImageOwnerDto,
  toPublicProfile,
  toPublicProfileBody,
} from './public-profile-mapper';
import { toProfileFailure } from './to-profile-failure';

const PROFILE_URL = '/api/public-profile';
const IMAGES_URL = '/api/images';

@Injectable()
export class PublicProfileHttpRepository extends PublicProfileRepository {
  private readonly http = inject(HttpClient);

  async get(): Promise<PublicProfile> {
    return toPublicProfile(await this.send(this.http.get<PublicProfileDto>(PROFILE_URL)));
  }

  async save(draft: PublicProfileDraft): Promise<PublicProfile> {
    const request = this.http.put<PublicProfileDto>(PROFILE_URL, toPublicProfileBody(draft));
    return toPublicProfile(await this.send(request));
  }

  async setCourtVisible(courtId: string, isVisible: boolean): Promise<PublicProfile> {
    const request = this.http.put<PublicProfileDto>(`${PROFILE_URL}/courts/${courtId}`, {
      showOnLanding: isVisible,
    });
    return toPublicProfile(await this.send(request));
  }

  uploadImage(owner: ImageOwner, file: File): Promise<ProfileImage> {
    const { ownerType, ownerId } = toImageOwnerDto(owner);
    const body = new FormData();
    body.append('file', file);
    body.append('ownerType', ownerType);
    if (ownerId !== undefined) {
      body.append('ownerId', ownerId);
    }
    return this.send(this.http.post<ProfileImage>(IMAGES_URL, body));
  }

  async removeImage(id: string): Promise<void> {
    await this.send(this.http.delete<void>(`${IMAGES_URL}/${id}`));
  }

  async reorderImages(owner: ImageOwner, ids: readonly string[]): Promise<void> {
    await this.send(this.http.put<void>(`${IMAGES_URL}/order`, toImageOrderBody(owner, ids)));
  }

  private async send<T>(request: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(request);
    } catch (error) {
      throw toProfileFailure(error);
    }
  }
}
