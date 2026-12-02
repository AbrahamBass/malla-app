import { inject, Injectable } from '@angular/core';
import { PaymentPolicy, NewPaymentPolicy } from '../domain/payment-policy';
import { PaymentPolicyRepository } from '../domain/payment-policy-repository';
import { CatalogState } from './catalog-state';

@Injectable()
export class PaymentPoliciesState extends CatalogState<PaymentPolicy, NewPaymentPolicy> {
  constructor() {
    super(inject(PaymentPolicyRepository));
  }
}
