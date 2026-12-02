import { inject, Injectable } from '@angular/core';
import { Court, NewCourt } from '../domain/court';
import { CourtRepository } from '../domain/court-repository';
import { CatalogState } from './catalog-state';

@Injectable()
export class CourtsState extends CatalogState<Court, NewCourt> {
  constructor() {
    super(inject(CourtRepository));
  }
}
