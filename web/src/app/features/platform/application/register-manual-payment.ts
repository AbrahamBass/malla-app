import { inject, Injectable } from '@angular/core';
import { BusinessDetail } from '../domain/business-detail';
import { ManualPayment } from '../domain/new-business';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class RegisterManualPayment {
  private readonly repository = inject(PlatformRepository);

  execute(id: string, payment: ManualPayment): Promise<BusinessDetail> {
    return this.repository.registerPayment(id, payment);
  }
}
