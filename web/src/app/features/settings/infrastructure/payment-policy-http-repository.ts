import { inject, Injectable } from '@angular/core';
import { PaymentPolicy, NewPaymentPolicy } from '../domain/payment-policy';
import { PaymentPolicyRepository } from '../domain/payment-policy-repository';
import { CatalogHttp } from './catalog-http';

const URL = '/api/payment-policies';

@Injectable()
export class PaymentPolicyHttpRepository extends PaymentPolicyRepository {
  private readonly api = inject(CatalogHttp);

  list(): Promise<readonly PaymentPolicy[]> {
    return this.api.list<PaymentPolicy>(URL);
  }

  create(draft: NewPaymentPolicy): Promise<PaymentPolicy> {
    return this.api.create<PaymentPolicy>(URL, draft);
  }

  remove(id: string): Promise<void> {
    return this.api.remove(URL, id);
  }
}
