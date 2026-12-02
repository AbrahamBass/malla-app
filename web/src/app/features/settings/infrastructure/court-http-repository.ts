import { inject, Injectable } from '@angular/core';
import { Court, NewCourt } from '../domain/court';
import { CourtRepository } from '../domain/court-repository';
import { CatalogHttp } from './catalog-http';

const URL = '/api/courts';

@Injectable()
export class CourtHttpRepository extends CourtRepository {
  private readonly api = inject(CatalogHttp);

  list(): Promise<readonly Court[]> {
    return this.api.list<Court>(URL);
  }

  create(draft: NewCourt): Promise<Court> {
    return this.api.create<Court>(URL, draft);
  }

  remove(id: string): Promise<void> {
    return this.api.remove(URL, id);
  }
}
