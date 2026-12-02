import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { CashMovement } from '../domain/cash-movement';
import { MovementPeriod, MovementRepository } from '../domain/movement-repository';
import { NewMovementRequest } from '../domain/register-movement';
import { MovementDto } from './movement-dto';
import { toMovement, toNewMovementDto } from './movement-mapper';

const URL = '/api/cash-movements';

@Injectable()
export class MovementHttpRepository extends MovementRepository {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  async list({ from, to }: MovementPeriod): Promise<readonly CashMovement[]> {
    let params = new HttpParams();
    params = from ? params.set('from', from) : params;
    params = to ? params.set('to', to) : params;
    return (await this.send(this.http.get<MovementDto[]>(URL, { params }))).map(toMovement);
  }

  async register(request: NewMovementRequest): Promise<void> {
    const body = toNewMovementDto(request);
    const headers = { [IDEMPOTENCY_HEADER]: this.keys.keyFor(body) };
    await this.send(this.http.post(URL, body, { headers }));
    this.keys.settle(body);
  }

  async void(id: string, reason: string): Promise<void> {
    await this.send(this.http.post(`${URL}/${id}/void`, { reason }));
  }

  private send<T>(response: Observable<T>): Promise<T> {
    return rejectingChanges(firstValueFrom(response));
  }
}
