import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { IDEMPOTENCY_HEADER } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassAvailability } from '../domain/class-availability';
import { ClassRepository } from '../domain/class-repository';
import { ClassSession } from '../domain/class-session';
import { WeekRange } from '../domain/class-week';
import { NewEnrollment } from '../domain/new-enrollment';
import { ClassAvailabilityDto, ClassSessionDto } from './class-dto';
import { toClassAvailability, toClassSession, toEnrollmentBody } from './class-mapper';

const CLASSES_URL = '/api/classes';

@Injectable()
export class ClassHttpRepository extends ClassRepository {
  private readonly http = inject(HttpClient);

  async listSessions({ from, to }: WeekRange): Promise<readonly ClassSession[]> {
    const request = this.http.get<readonly ClassSessionDto[]>(CLASSES_URL, {
      params: { from, to },
    });
    return (await rejectingChanges(firstValueFrom(request))).map(toClassSession);
  }

  async availability(instructorId: string, date: IsoDate): Promise<ClassAvailability> {
    const request = this.http.get<ClassAvailabilityDto>(`${CLASSES_URL}/availability`, {
      params: { instructorId, date },
    });
    return toClassAvailability(await rejectingChanges(firstValueFrom(request)));
  }

  async enroll(enrollment: NewEnrollment): Promise<void> {
    const headers = { [IDEMPOTENCY_HEADER]: crypto.randomUUID() };
    const request = this.http.post<unknown>(
      `${CLASSES_URL}/enrollments`,
      toEnrollmentBody(enrollment),
      { headers },
    );
    await rejectingChanges(firstValueFrom(request));
  }

  async cancelEnrollment(id: string): Promise<void> {
    await rejectingChanges(
      firstValueFrom(this.http.delete<void>(`${CLASSES_URL}/enrollments/${id}`)),
    );
  }

  async cancelSession(id: string): Promise<void> {
    const request = this.http.post<void>(`${CLASSES_URL}/sessions/${id}/cancel`, null);
    await rejectingChanges(firstValueFrom(request));
  }
}
