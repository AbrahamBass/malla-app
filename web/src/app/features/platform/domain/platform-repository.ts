import { Business } from './business';
import { BusinessDetail } from './business-detail';
import { BusinessCredentials, ManualPayment, NewBusiness } from './new-business';

export abstract class PlatformRepository {
  abstract list(): Promise<readonly Business[]>;
  abstract detail(id: string): Promise<BusinessDetail>;
  abstract create(business: NewBusiness): Promise<BusinessCredentials>;
  abstract extendTrial(id: string, days: number): Promise<BusinessDetail>;
  abstract suspend(id: string): Promise<BusinessDetail>;
  abstract reactivate(id: string): Promise<BusinessDetail>;
  abstract hideListing(id: string): Promise<BusinessDetail>;
  abstract showListing(id: string): Promise<BusinessDetail>;
  abstract registerPayment(id: string, payment: ManualPayment): Promise<BusinessDetail>;
}
