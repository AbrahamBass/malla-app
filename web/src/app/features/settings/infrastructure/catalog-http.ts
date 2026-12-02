import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';

@Injectable()
export class CatalogHttp {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  list<Dto>(url: string): Promise<Dto[]> {
    return rejectingChanges(firstValueFrom(this.http.get<Dto[]>(url)));
  }

  async create<Dto>(url: string, body: object): Promise<Dto> {
    const headers = { [IDEMPOTENCY_HEADER]: this.keys.keyFor(body) };
    const created = await rejectingChanges(
      firstValueFrom(this.http.post<Dto>(url, body, { headers })),
    );
    this.keys.settle(body);
    return created;
  }

  remove(url: string, id: string): Promise<void> {
    return rejectingChanges(firstValueFrom(this.http.delete<void>(`${url}/${id}`)));
  }
}
