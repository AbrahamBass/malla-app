import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import {
  Instructor,
  InstructorDraft,
  InstructorPhoto,
  InstructorSchedule,
  OfferDraft,
} from '../domain/instructor';
import { InstructorRepository } from '../domain/instructor-repository';
import { InstructorDto, InstructorPhotoDto } from './class-dto';
import { toInstructor, toInstructorBody, toOffersBody, toScheduleBody } from './class-mapper';
import { toInstructorFailure } from './to-instructor-failure';

const INSTRUCTORS_URL = '/api/instructors';
const IMAGES_URL = '/api/images';
const INSTRUCTOR_OWNER = 'instructor';

@Injectable()
export class InstructorHttpRepository extends InstructorRepository {
  private readonly http = inject(HttpClient);

  async list(): Promise<readonly Instructor[]> {
    const dtos = await this.send(this.http.get<readonly InstructorDto[]>(INSTRUCTORS_URL));
    return dtos.map(toInstructor);
  }

  async get(id: string): Promise<Instructor> {
    return toInstructor(await this.send(this.http.get<InstructorDto>(`${INSTRUCTORS_URL}/${id}`)));
  }

  async create(draft: InstructorDraft): Promise<Instructor> {
    const request = this.http.post<InstructorDto>(INSTRUCTORS_URL, toInstructorBody(draft));
    return toInstructor(await this.send(request));
  }

  async update(id: string, draft: InstructorDraft): Promise<Instructor> {
    const request = this.http.put<InstructorDto>(
      `${INSTRUCTORS_URL}/${id}`,
      toInstructorBody(draft),
    );
    return toInstructor(await this.send(request));
  }

  async saveSchedule(id: string, schedule: InstructorSchedule): Promise<Instructor> {
    const request = this.http.put<InstructorDto>(
      `${INSTRUCTORS_URL}/${id}/schedule`,
      toScheduleBody(schedule),
    );
    return toInstructor(await this.send(request));
  }

  async saveOffers(id: string, offers: readonly OfferDraft[]): Promise<Instructor> {
    const request = this.http.put<InstructorDto>(
      `${INSTRUCTORS_URL}/${id}/offers`,
      toOffersBody(offers),
    );
    return toInstructor(await this.send(request));
  }

  uploadPhoto(id: string, file: File): Promise<InstructorPhoto> {
    const body = new FormData();
    body.append('file', file);
    body.append('ownerType', INSTRUCTOR_OWNER);
    body.append('ownerId', id);
    return this.send(this.http.post<InstructorPhotoDto>(IMAGES_URL, body));
  }

  private async send<T>(request: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(request);
    } catch (error) {
      throw toInstructorFailure(error);
    }
  }
}
