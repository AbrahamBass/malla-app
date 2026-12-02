export abstract class CatalogRepository<Item, Draft> {
  abstract list(): Promise<readonly Item[]>;
  abstract create(draft: Draft): Promise<Item>;
  abstract remove(id: string): Promise<void>;
}
