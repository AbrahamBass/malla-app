import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { IsoDate } from '../../../shared/domain/iso-date';
import { Booking } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { BookingRepository } from '../domain/booking-repository';
import { BookingWindow } from '../domain/booking-window';
import { Court } from '../domain/court';
import { CourtHours } from '../domain/free-hours';
import { NewBooking } from '../domain/new-booking';
import { BookingDto, CourtDto } from './booking-dto';
import { toBooking, toCourt, toNewBookingDto, toStatusDto } from './booking-mapper';

const URL = '/api/bookings';

@Injectable()
export class BookingHttpRepository extends BookingRepository {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  async listCourts(): Promise<readonly Court[]> {
    return (await this.send(this.http.get<CourtDto[]>('/api/courts'))).map(toCourt);
  }

  async list({ from, to }: BookingWindow): Promise<readonly Booking[]> {
    const params = { from, to };
    return (await this.send(this.http.get<BookingDto[]>(URL, { params }))).map(toBooking);
  }

  freeHours(date: IsoDate): Promise<readonly CourtHours[]> {
    return this.send(this.http.get<CourtHours[]>(`${URL}/free-hours`, { params: { date } }));
  }

  async create(booking: NewBooking): Promise<void> {
    const body = toNewBookingDto(booking);
    const headers = { [IDEMPOTENCY_HEADER]: this.keys.keyFor(body) };
    await this.send(this.http.post(URL, body, { headers }));
    this.keys.settle(body);
  }

  async changeStatus(id: string, status: StatusChange): Promise<void> {
    await this.send(this.http.post(`${URL}/${id}/status`, { status: toStatusDto(status) }));
  }

  private send<T>(response: Observable<T>): Promise<T> {
    return rejectingChanges(firstValueFrom(response));
  }
}
