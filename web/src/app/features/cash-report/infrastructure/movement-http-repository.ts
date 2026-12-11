import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { MovementPage, MovementQuery } from '../domain/movement-page';
import { MovementRepository } from '../domain/movement-repository';
import { NewMovementRequest } from '../domain/register-movement';
import { MovementPageDto } from './movement-page-dto';
import { toMovementPage, toNewMovementDto, toQueryParams } from './movement-mapper';

const URL = '/api/cash-movements';

@Injectable()
export class MovementHttpRepository extends MovementRepository {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  async list(query: MovementQuery): Promise<MovementPage> {
    const params = toQueryParams(query);
    return toMovementPage(await this.send(this.http.get<MovementPageDto>(URL, { params })));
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
