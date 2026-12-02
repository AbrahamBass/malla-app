import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { IsoDate } from '../../../shared/domain/iso-date';
import { AvailabilityException, ExceptionRule } from '../domain/availability-exception';
import {
  Availability,
  AvailabilityRepository,
  WeeklySettings,
} from '../domain/availability-repository';
import { AvailabilityDto } from './availability-dto';
import { toAvailability } from './availability-mapper';

const URL = '/api/availability';
const EXCEPTIONS_URL = `${URL}/exceptions`;

@Injectable()
export class AvailabilityHttpRepository extends AvailabilityRepository {
  private readonly http = inject(HttpClient);

  load(): Promise<Availability> {
    return this.read(this.http.get<AvailabilityDto>(URL));
  }

  saveSchedule(settings: WeeklySettings): Promise<Availability> {
    return this.read(this.http.put<AvailabilityDto>(`${URL}/schedule`, settings));
  }

  block(dates: readonly IsoDate[], rule: ExceptionRule): Promise<Availability> {
    const range = rule.kind === 'time_range' ? { from: rule.from, to: rule.to } : {};
    return this.read(this.http.post<AvailabilityDto>(EXCEPTIONS_URL, { dates, ...range }));
  }

  unblock(exception: AvailabilityException): Promise<Availability> {
    const date = new HttpParams().set('date', exception.date);
    const params =
      exception.kind === 'time_range'
        ? date.set('from', exception.from).set('to', exception.to)
        : date;
    return this.read(this.http.delete<AvailabilityDto>(EXCEPTIONS_URL, { params }));
  }

  private async read(response: Observable<AvailabilityDto>): Promise<Availability> {
    return toAvailability(await rejectingChanges(firstValueFrom(response)));
  }
}
