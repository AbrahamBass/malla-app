import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { CatalogRepository } from '../domain/catalog-repository';

export class FakeCatalogRepository<Draft extends object> extends CatalogRepository<
  Draft & { readonly id: string },
  Draft
> {
  rejection: string | null = null;
  private items: (Draft & { readonly id: string })[];

  constructor(initial: (Draft & { readonly id: string })[] = []) {
    super();
    this.items = initial;
  }

  async list(): Promise<readonly (Draft & { readonly id: string })[]> {
    return this.items;
  }

  async create(draft: Draft): Promise<Draft & { readonly id: string }> {
    this.ensureAccepted();
    const created = { ...draft, id: `new-${this.items.length}` };
    this.items = [...this.items, created];
    return created;
  }

  async remove(id: string): Promise<void> {
    this.ensureAccepted();
    this.items = this.items.filter((item) => item.id !== id);
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
