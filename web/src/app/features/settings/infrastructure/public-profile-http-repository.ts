import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { ProfilePhoto, PublicProfile, PublicProfileDraft } from '../domain/public-profile';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { PublicProfileDto } from './public-profile-dto';
import { toPublicProfile, toPublicProfileBody } from './public-profile-mapper';

const URL = '/api/public-profile';
const PHOTOS_URL = `${URL}/photos`;

@Injectable()
export class PublicProfileHttpRepository extends PublicProfileRepository {
  private readonly http = inject(HttpClient);

  async get(): Promise<PublicProfile> {
    return toPublicProfile(
      await rejectingChanges(firstValueFrom(this.http.get<PublicProfileDto>(URL))),
    );
  }

  async save(draft: PublicProfileDraft): Promise<PublicProfile> {
    const body = toPublicProfileBody(draft);
    return toPublicProfile(
      await rejectingChanges(firstValueFrom(this.http.put<PublicProfileDto>(URL, body))),
    );
  }

  async submit(): Promise<PublicProfile> {
    return toPublicProfile(
      await rejectingChanges(firstValueFrom(this.http.post<PublicProfileDto>(`${URL}/submit`, {}))),
    );
  }

  uploadPhoto(file: File): Promise<ProfilePhoto> {
    const body = new FormData();
    body.append('file', file);
    return rejectingChanges(firstValueFrom(this.http.post<ProfilePhoto>(PHOTOS_URL, body)));
  }

  async removePhoto(id: string): Promise<void> {
    await rejectingChanges(firstValueFrom(this.http.delete<void>(`${PHOTOS_URL}/${id}`)));
  }

  async reorderPhotos(ids: readonly string[]): Promise<void> {
    await rejectingChanges(firstValueFrom(this.http.put<void>(`${PHOTOS_URL}/order`, { ids })));
  }
}
