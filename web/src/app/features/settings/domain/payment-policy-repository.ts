import { CatalogRepository } from './catalog-repository';
import { NewPaymentPolicy, PaymentPolicy } from './payment-policy';

export abstract class PaymentPolicyRepository extends CatalogRepository<
  PaymentPolicy,
  NewPaymentPolicy
> {}
