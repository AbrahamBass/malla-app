import { CatalogRepository } from './catalog-repository';
import { Court, NewCourt } from './court';

export abstract class CourtRepository extends CatalogRepository<Court, NewCourt> {}
