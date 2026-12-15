import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Business } from '../domain/business';
import { BusinessDetail } from '../domain/business-detail';
import { BusinessCredentials, ManualPayment, NewBusiness } from '../domain/new-business';
import { PlatformRepository } from '../domain/platform-repository';
import { aBusiness, aDetail, someCredentials } from './a-business';

export class FakePlatformRepository extends PlatformRepository {
  businesses: readonly Business[] = [];
  details = new Map<string, BusinessDetail>();
  isDown = false;
  rejection: string | null = null;
  credentials: BusinessCredentials = someCredentials();
  listCalls = 0;
  detailCalls = 0;
  readonly created: NewBusiness[] = [];
  readonly extensions: { id: string; days: number }[] = [];
  readonly suspensions: string[] = [];
  readonly reactivations: string[] = [];
  readonly hidings: string[] = [];
  readonly showings: string[] = [];
  readonly payments: { id: string; payment: ManualPayment }[] = [];

  async list(): Promise<readonly Business[]> {
    this.listCalls += 1;
    this.ensureUp();
    return this.businesses;
  }

  async detail(id: string): Promise<BusinessDetail> {
    this.detailCalls += 1;
    this.ensureUp();
    return this.find(id);
  }

  async create(business: NewBusiness): Promise<BusinessCredentials> {
    this.ensureUp();
    this.ensureAccepted();
    this.created.push(business);
    return this.credentials;
  }

  async extendTrial(id: string, days: number): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.extensions.push({ id, days });
    return this.find(id);
  }

  async suspend(id: string): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.suspensions.push(id);
    return this.replace(id, { status: 'suspended', access: 'blocked', blockReason: 'suspended' });
  }

  async reactivate(id: string): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.reactivations.push(id);
    return this.replace(id, { status: 'active', access: 'trial', blockReason: null });
  }

  async hideListing(id: string): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.hidings.push(id);
    return this.replace(id, { listing: 'hidden' });
  }

  async showListing(id: string): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.showings.push(id);
    return this.replace(id, { listing: 'published' });
  }

  async registerPayment(id: string, payment: ManualPayment): Promise<BusinessDetail> {
    this.ensureUp();
    this.ensureAccepted();
    this.payments.push({ id, payment });
    return this.replace(id, { access: 'paid', hasPaid: true });
  }

  private find(id: string): BusinessDetail {
    return this.details.get(id) ?? aDetail({ business: aBusiness({ id }) });
  }

  private replace(id: string, changes: Partial<Business>): BusinessDetail {
    const current = this.find(id);
    const updated = { ...current, business: { ...current.business, ...changes } };
    this.details.set(id, updated);
    return updated;
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
